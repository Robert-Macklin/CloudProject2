import io
import json
import logging
import os
import uuid
import azure.functions as func
from azure.storage.blob import BlobServiceClient
import pandas as pd

app = func.FunctionApp()


@app.event_grid_trigger(arg_name="event")
@app.cosmos_db_output(
    arg_name="outputdoc",
    database_name="db-dietapp",
    container_name="analysised-data",
    connection="CosmosDbConnection",
    create_if_not_exists=False,
)
def process_and_split_csv(
    event: func.EventGridEvent,
    outputdoc: func.Out[str],
):
    payload = event.get_json()
    blob_url = payload.get("url", "")
    logging.info(f"Event Grid triggered: subject={event.subject}, url={blob_url}")

    try:
        conn_str = os.environ["DietConnectionStorage"]
        blob_service = BlobServiceClient.from_connection_string(conn_str)

        # Example subject format: /blobServices/default/containers/datasets/blobs/<name>
        parts = event.subject.split("/blobs/", 1)
        blob_name = parts[1] if len(parts) == 2 else blob_url.rsplit("/", 1)[-1]

        blob_client = blob_service.get_blob_client(container="datasets", blob=blob_name)
        blob_data = blob_client.download_blob().readall()

        df = pd.read_csv(io.BytesIO(blob_data))
        logging.info(f"{blob_name} retrieved!")

        df.dropna(inplace=True)
        df.drop_duplicates(inplace=True, subset=["Recipe_name"])
        df["Diet_type"] = df["Diet_type"].astype(str).str.strip().str.title()
        df["Cuisine_type"] = df["Cuisine_type"].astype(str).str.strip().str.title()

        csv_buffer = io.StringIO()
        df.to_csv(csv_buffer, index=False)

        cleaned_blob_client = blob_service.get_blob_client(
            container="cleaneddatasets", blob=blob_name
        )
        cleaned_blob_client.upload_blob(
            csv_buffer.getvalue().encode("utf-8"), overwrite=True
        )

        avg_macros = (
            df.groupby("Diet_type")[["Protein(g)", "Carbs(g)", "Fat(g)"]]
            .mean()
            .round(2)
        )

        diet_counts = df["Diet_type"].value_counts().reset_index()
        diet_counts.columns = ["Diet_type", "count"]

        cusine_amount = pd.crosstab(df["Diet_type"], df["Cuisine_type"]).reset_index()
        melted_cusine = cusine_amount.melt(
            id_vars=["Diet_type"], var_name="Cuisine_type", value_name="Count"
        )

        summary_doc = {
            "id": f"summary-{blob_name}",
            "source_blob": blob_name,
            "cleaned_blob": f"cleaneddatasets/{blob_name}",
            "row_count": len(df),
            "data": {
                "Averages": json.loads(avg_macros.reset_index().to_json(orient="records")),
                "DietCounts": json.loads(diet_counts.to_json(orient="records")),
                "CusineAmounts": json.loads(melted_cusine.to_json(orient="records")),
            },
        }

        outputdoc.set(json.dumps(summary_doc, allow_nan=False))
        logging.info(f"Saved cleaned blob and Cosmos DB summary for {blob_name}.")
    except Exception as e:
        logging.error(f"Failed to process CSV from Event Grid event: {str(e)}")
        raise