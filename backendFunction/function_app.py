import azure.functions as func
import logging
import json
import io
import os
import time
import pandas as pd
import utild
from azure.storage.blob import BlobServiceClient
from azure.cosmos import CosmosClient

app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)

##Get Data
@app.route(route="dietAppBackend")
@app.cosmos_db_input(
    arg_name="doc",
    database_name="db-dietapp",
    container_name="analysised-data",
    connection="CosmosDBConnection",
    id="summary-All_Diets.csv",
    partition_key="summary-All_Diets.csv"
)
def dietAppBackend(req: func.HttpRequest, doc: func.DocumentList) -> func.HttpResponse:
    logging.info('Python HTTP trigger function processed a request to retrive and process csv.')

    startTime = time.perf_counter()

    try:
        containerName = "cleaneddatasets"
        blobName = "All_Diets.csv"
        logging.info(f'Retriving {blobName} from {containerName}.')
        connectionString = os.environ["DietConnectionStorage"]
        

        blobServiceClient = BlobServiceClient.from_connection_string(connectionString)
        blobClient = blobServiceClient.get_blob_client(container=containerName, blob=blobName)

        downloadStream = blobClient.download_blob()
        blobData = downloadStream.readall()

        df = pd.read_csv(io.BytesIO(blobData))
        rawRecords = df.to_dict(orient="records")
        logging.info(f'{blobName} retrieved!')

        
        rawSummary = doc[0].get("data")
        summaryItem = json.loads(rawSummary) if isinstance(rawSummary, str) else rawSummary
        logging.info(f'Stored data retrieved from Cosmos DB!')

        combinedData = {
            **summaryItem,
            "RawData": rawRecords,
        }
        
        ##exceutionTime
        endTime = time.perf_counter()
        executionTimeMs = round((endTime - startTime) * 1000, 2)

        response_payload = {
            "metadata": {
                "executionTimeMs": executionTimeMs,
                "HadError": False
            },
            "data": combinedData
        }

        return func.HttpResponse(
            json.dumps(response_payload),
            status_code=200,
            mimetype="application/json",
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, OPTIONS"
            }
        )

    except Exception as e:
        logging.error(f"Failed to read CSV from blob: {str(e)}")

        ##exceutionTime
        endTime = time.perf_counter()
        executionTimeMs = round((endTime - startTime) * 1000, 2)
        
        error_payload = {
            "metadata": {
                    "executionTimeMs": executionTimeMs,
                    "HadError": True
            },
            "error": str(e)
        }
        
        return func.HttpResponse(
            json.dumps(error_payload),
            status_code=200,
            mimetype="application/json",
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, OPTIONS"
            }
        )

##Register Passwprd
@app.route(route="register",methods=["POST"], auth_level=func.AuthLevel.FUNCTION)
@app.cosmos_db_output(arg_name="outdoc",
    database_name="db-dietapp",
    container_name="db-users",
    connection="CosmosDBConnection",)
def register(req: func.HttpRequest, outdoc: func.Out[func.Document]) -> func.HttpResponse:
    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse("Invalid JSON body.", status_code=400)

    username = (body.get("User") or "").strip()
    password = body.get("Password") or ""

    logging.info('JSON retrieved!')

    if not username or len(password) < 8:
        logging.info('Invalid Username or Password')
        return func.HttpResponse("Username and a password with at least 8 characters are required.", status_code=400)

    try:
        hashedPassword = utild.hashPassword(password)
    except ValueError as e:
        return func.HttpResponse(str(e), status_code=400)

    logging.info('Password Hashed')

    doc = {
        "id": username,
        "User": username,
        "HashedPassword": hashedPassword
    }
    outdoc.set(func.Document.from_json(json.dumps(doc)))
    
    logging.info('Account Saved')
    return func.HttpResponse(
        json.dumps({"ok":True,"User": username}),
        status_code=201,
        mimetype="application/json"
    )

_cosmos_container = None

def getUsersConatiner():
    global _cosmos_container
    if _cosmos_container is None:
        client = CosmosClient.from_connection_string(os.environ["CosmosDBConnection"])
        db = client.get_database_client(os.environ["CosmosDBName"])
        _cosmos_container = db.get_container_client(os.environ["CosmosDBContainer"])
    return _cosmos_container

@app.route(route="login", methods=["POST"], auth_level=func.AuthLevel.FUNCTION)
def login(req: func.HttpRequest) -> func.HttpResponse:
    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse("Invalid JSON body.", status_code=400)

    username = (body.get("User") or "").strip()
    password = body.get("Password") or ""

    
    logging.info('JSON retrieved!')

    if not username or not password:
        logging.info('Invalid Username or Password')
        return func.HttpResponse("Invalid Credentials.", status_code=400)

    container = getUsersConatiner()
    items = list(
        container.query_items(
            query="SELECT TOP 1 c.User, c.HashedPassword FROM c WHERE c.User = @user",
            parameters=[{"name": "@user", "value": username}],
            enable_cross_partition_query=True
        )
    )

    

    storedHash = items[0].get("HashedPassword","") if items else ""
    logging.info(f'Hashed Password is: f{storedHash}')
    isValid = utild.verifyPassword(password,storedHash)
    logging.info(f'Passwords match? f{isValid}')

    if not isValid:
        return func.HttpResponse("Invalid Credentials.", status_code=400)

    return func.HttpResponse(
        json.dumps({"authenticated": True, "User": items[0]["User"]}),
        status_code=200,
        mimetype="application/json"
    )

@app.route(route="oauth-login", methods=["POST"], auth_level=func.AuthLevel.FUNCTION)
def oauth_login(req: func.HttpRequest) -> func.HttpResponse:
    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse("Invalid JSON body.", status_code=400)
    provider = (body.get("provider") or "").strip().lower()
    providerUserId = str(body.get("providerUserId") or "").strip()
    email = (body.get("email") or "").strip() or None
    suggestedUsername = (body.get("suggestedUsername") or "").strip()

    if not provider or not providerUserId:
        return func.HttpResponse("provider and providerUserId are required.", status_code=400)

    oauth_key = f"{provider}:{providerUserId}"
    container = getUsersConatiner()

    logging.info(f"Container optained")

    matched = list(
        container.query_items(
            query="SELECT TOP 1 c.id, c.User FROM c WHERE c.OAuthProviderKey = @oauthKey",
            parameters=[{"name": "@oauthKey", "value": oauth_key}],
            enable_cross_partition_query=True,
        )
    )
    
    logging.info(f"Matched List optained")

    if matched:
        resolvedUser = matched[0].get("User") or matched[0].get("id")
        return func.HttpResponse(
            json.dumps({"authenticated": True, "User": resolvedUser}),
            status_code=200,
            mimetype="application/json",
        )
    
    
    logging.info(f"Creating new doc.")

    username = utild.resolveUniqueName(container, suggestedUsername or email or oauth_key, oauth_key)
    doc = {
        "id": username,
        "User": username,
        "HashedPassword": None,
        "AuthProvider": provider,
        "OAuthProviderKey": oauth_key,
        "Email": email,
    }
    
    logging.info(f"doc created.")
    
    container.create_item(body=doc)

    logging.info(f"OAuth user created/logged in: {username} ({oauth_key})")
    return func.HttpResponse(
        json.dumps({"authenticated": True, "User": username}),
        status_code=200,
        mimetype="application/json",
    )