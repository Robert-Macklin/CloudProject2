import azure.functions as func
import logging
import json
import io
import os
import time
import pandas as pd
from azure.storage.blob import BlobServiceClient

app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)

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

    start_time = time.perf_counter()

    try:
        container_name = "cleaneddatasets"
        blob_name = "All_Diets.csv"
        logging.info(f'Retriving {blob_name} from {container_name}.')
        connection_string = os.environ["DietConnectionStorage"]
        

        blob_service_client = BlobServiceClient.from_connection_string(connection_string)
        blob_client = blob_service_client.get_blob_client(container=container_name, blob=blob_name)

        download_stream = blob_client.download_blob()
        blob_data = download_stream.readall()

        df = pd.read_csv(io.BytesIO(blob_data))
        raw_records = df.to_dict(orient="records")
        logging.info(f'{blob_name} retrieved!')

        
        raw_summary = doc[0].get("data")
        summary_item = json.loads(raw_summary) if isinstance(raw_summary, str) else raw_summary
        logging.info(f'Stored data retrieved from Cosmos DB!')

        combined_data = {
            **summary_item,
            "RawData": raw_records,
        }
        
        ##exceutionTime
        end_time = time.perf_counter()
        execution_time_ms = round((end_time - start_time) * 1000, 2)

        response_payload = {
            "metadata": {
                "executionTimeMs": execution_time_ms,
                "HadError": False
            },
            "data": combined_data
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
        end_time = time.perf_counter()
        execution_time_ms = round((end_time - start_time) * 1000, 2)
        
        error_payload = {
            "metadata": {
                    "executionTimeMs": execution_time_ms,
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