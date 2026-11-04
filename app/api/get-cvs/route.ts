import { NextResponse } from 'next/server';

export type dietRow = {
    "Diet_type": string,
    "Recipe_name": string,
    "Cuisine_type": string,
    "Protein(g)": number,
    "Carbs(g)": number,
    "Fat(g)": number,
    "Extraction_day": string,
    "Extraction_time": string
}

export type averageRow = {
    "Diet_type": string,
    "Protein(g)": number,
    "Carbs(g)": number,
    "Fat(g)": number
}

export type metaData = {
    executionTimeMs: number,
    HadError: boolean
}

export type dietData = {
    metaData: metaData,
    data: {
        RawData: dietRow[],
        TopProtein: dietRow[],
        TopFat: dietRow[],
        TopCarbs: dietRow[],
        Averages: averageRow[]
    }
}

export async function GET() {
  try {
    const azureFunctionUrl = process.env.AZURE_FUNCTION_URL || 'http://localhost:7071/api/dietAppBackend';

    const response = await fetch(azureFunctionUrl, {
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Azure Function error: ${response.statusText}`);
    }

    const data = await response.json();

    if (data.metaData.HadError) {
        throw new Error("Had an issue retriving data from the cloud.")
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Failed to proxy request to Azure Function:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}