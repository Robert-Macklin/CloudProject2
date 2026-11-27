import azure.functions as func
import logging
import json
import io
import csv
import os
import time
import pandas as pd
import uuid
from azure.storage.blob import BlobServiceClient

app = func.FunctionApp()

@app.blob_trigger(
    arg_name="inputblob",
    path="datasets/{name}",
    connection="DietConnectionStorage",
)
@app.blob_output(
    arg_name="outputblob",
    path="cleaneddatasets/{name}",
    connection="DietConnectionStorage",
)
@app.cosmos_db_output(
    arg_name="outputdoc",
    database_name="db-dietapp",
    container_name="analysised-data",
    connection="CosmosDbConnection",
    create_if_not_exists=False,
)
def process_and_split_csv(
    inputblob: func.InputStream,
    cleanedblob: func.Out[bytes],
    outputdoc: func.Out[str],
):
    logging.info(
        f"Processing blob: name={inputblob.name}, size={inputblob.length} bytes"
    )
    try:
        blob_data = inputblob.read()
        blob_name = inputblob.name
        
        df = pd.read_csv(io.BytesIO(blob_data))
        logging.info(f'{blob_name} retrieved!')

        ##Data processing
        logging.info(f'Processing data from {blob_name}')

        df.dropna(inplace=True)
        df.drop_duplicates(inplace=True,subset=["Recipe_name"])

        #Write to cleaned Storage
        csv_buffer = io.StringIO()
        df.to_csv(csv_buffer, index=False)
        cleanedblob.set(csv_buffer.getvalue().encode("utf-8"))

        df["Diet_type"] = df["Diet_type"].str.strip().str.title()
        df["Cuisine_type"] = df["Cuisine_type"].str.strip().str.title()

        #Bar Graph
        avg_macros = (
        df.groupby("Diet_type")[
            ["Protein(g)", "Carbs(g)", "Fat(g)"]
        ]
        .mean()
        .round(2)
        )

        #Pie Chart
        diet_counts = df["Diet_type"].value_counts().reset_index()
        diet_counts.columns = ['diet_type','count']

        #Scatter Map
        cusine_amount = pd.crosstab(df["Diet_type"],df["Cuisine_type"]).reset_index()
        melted_cusine = cusine_amount.melt(id_vars=['Diet_type'], var_name='Cuisine_type', value_name='Count')

        summary_doc = {
            "id": f"summary-{uuid.uuid4().hex}",
            "source_blob": inputblob.name,
            "cleaned_blob": f"datasets/{inputblob.name}",
            "row_count": len(df),
            "data": {
                "Averages": json.loads(avg_macros.reset_index().to_json(orient="records")),
                "DietCounts": json.loads(diet_counts.to_json(orient="records")),
                "CusineAmounts": json.loads(melted_cusine.to_json(orient="records")),
            },
        }

        outputdoc.set(json.dumps(summary_doc, allow_nan=False))
        logging.info(f"Saved cleaned blob and Cosmos DB summary for {inputblob.name}.")

        
        logging.info(f'Data from {blob_name} has been processed.')
    except Exception as e:
        logging.error(f"Failed to read CSV from blob: {str(e)}")