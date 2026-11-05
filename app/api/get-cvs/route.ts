import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic'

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

export type dietCounts = {
    "diet_type": string,
    "count": number,
}

export type averageRow = {
    "Diet_type": string,
    "Protein(g)": number,
    "Carbs(g)": number,
    "Fat(g)": number
}

export type cusineAmounts = {
    Diet_type: string,
    Cuisine_type: string,
    Count: number
}

export type metadata = {
    executionTimeMs: number,
    HadError: boolean
}

export type dietData = {
    metadata: metadata,
    data: {
        RawData: dietRow[],
        Averages: averageRow[],
        DietCounts: dietCounts[],
        CusineAmounts: cusineAmounts[]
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

    if(data.metadata.HadError) {
      throw new Error("Azure failed to load blob. Please check if the csv exists.")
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