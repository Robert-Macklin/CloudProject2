import azure.functions as func
import logging
import json
import io
import csv
import os
import time
import pandas as pd
from azure.storage.blob import BlobServiceClient

app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)

@app.route(route="dietAppBackend")
def dietAppBackend(req: func.HttpRequest) -> func.HttpResponse:
    logging.info('Python HTTP trigger function processed a request to retrive and process csv.')

    start_time = time.perf_counter()

    try:
        container_name = "datasets"
        blob_name = "All_Diets.csv"
        logging.info(f'Retriving {blob_name} from {container_name}.')
        connection_string = os.environ["DietConnectionStorage"]
        

        blob_service_client = BlobServiceClient.from_connection_string(connection_string)
        blob_client = blob_service_client.get_blob_client(container=container_name, blob=blob_name)

        download_stream = blob_client.download_blob()
        blob_data = download_stream.readall()

        df = pd.read_csv(io.BytesIO(blob_data))
        logging.info(f'{blob_name} retrieved!')

        ##Data processing
        logging.info(f'Processing data from {blob_name}')

        df.dropna(inplace=True)
        df.drop_duplicates(inplace=True,subset=["Recipe_name"])

        df["Diet_type"] = df["Diet_type"].str.strip().str.title()
        df["Cuisine_type"] = df["Cuisine_type"].str.strip().str.title()

        avg_macros = (
        df.groupby("Diet_type")[
            ["Protein(g)", "Carbs(g)", "Fat(g)"]
        ]
        .mean()
        .round(2)
        )

        top_protein = (
            df.sort_values("Protein(g)", ascending=False)
            .groupby("Diet_type")
            .head(5)
        )

        top_carbs = (
            df.sort_values("Carbs(g)", ascending=False)
            .groupby("Diet_type")
            .head(5)
        )

        top_fat = (
            df.sort_values("Fat(g)", ascending=False)
            .groupby("Diet_type")
            .head(5)
        )

        
        logging.info(f'Data from {blob_name} has been processed.')
        ##exceutionTime
        end_time = time.perf_counter()
        execution_time_ms = round((end_time - start_time) * 1000, 2)

        response_payload = {
            "metadata": {
                "executionTimeMs": execution_time_ms,
                "HadError": False
            },
            "data": {
                "RawData": df.to_dict(orient='records'),
                "TopProtein": top_protein.to_dict(orient='records'),
                "TopFat": top_fat.to_dict(orient='records'),
                "TopCarbs": top_carbs.to_dict(orient='records'),
                "Averages": avg_macros.reset_index().to_dict(orient="records")
            },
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