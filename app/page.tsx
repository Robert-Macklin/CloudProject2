'use client'
import Image from "next/image";
import Card from "./components/Card";
import { useEffect, useMemo, useState } from "react";
import DietItemRow from "./components/DietItemRow";
import BarGraph from "./components/BarGraph";
import PieGraph from "./components/PieGraph";
import ScatterPlot from "./components/ScatterPlot";
import ScatterGraph from "./components/ScatterPlot";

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

type dietTypes = "paleo"|"vegan"|"keto"|"mediterranean"|"dash"|"All"

export default function Home() {
  const [data,setData] = useState<dietData|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState<string|null>();

  const [dietSelected,setDietSelected] = useState<dietTypes>("All");
  const allTypes: dietTypes[] = ["All","dash","keto","mediterranean","paleo","vegan"]
  
  //Pages
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  //Graph
  const [graph, setGraph] = useState<averageRow[]>([]);

  const filteredData = useMemo(() => {
    if (!data) return [];

    const parsedData = dietSelected == "All" ? data.data.RawData : data.data.RawData.filter((row)=> row.Diet_type.toLowerCase() == dietSelected);

    if (!searchQuery.trim()) return parsedData;

    const query = searchQuery.toLowerCase();

    return parsedData.filter((row) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(query)
      )
    );
  }, [data, searchQuery,dietSelected]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage,dietSelected]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery,dietSelected]);

  //Graph
  useEffect(()=>{
    if (!data) {
      setGraph([]);
      return
    };
    const aveRow = data.data.Averages.find((a)=> a.Diet_type.toLowerCase() == dietSelected);
    if(!aveRow) {
      setGraph([]);
      return
    }
    setGraph([aveRow])
  },[dietSelected])

  useEffect(()=>{
    loadData();
  },[])

  async function loadData() {
      try {
        setLoading(true);
        setError("");

      // Use NEXT_PUBLIC_ so the browser can read the environment variable
        const azureFunctionUrl = process.env.NEXT_PUBLIC_AZURE_FUNCTION_URL || 'http://localhost:7071/';

        const res = await fetch(azureFunctionUrl, {
          cache: 'no-store',
        });

        if (!res.ok) {
          throw new Error(`Azure Function error: ${res.statusText}`);
        }

        const json: dietData = await res.json();

        if (json.metadata.HadError) {
          throw new Error("Azure failed to load blob. Please check if the csv exists.");
        }

        setData(json);
      }
      catch (err) {
        setError(err instanceof Error? err.message : "Something went wrong.");
      }
      finally {
        setLoading(false)
      }
    };


  if(loading) {
    return (
    <main className="p-4 flex flex-col gap-2">
      <Card title={"Loading"}>
        <div></div>
      </Card>
    </main>
    )
  }

  if(error || !data) {
    return (
    <main className="p-4 flex flex-col gap-2">
      <Card title={"Error"}>
        <p>{error}</p>
      </Card>
      <Card>
          <div className="flex flex-col gap-2">
            {data && (
              <p className="text-slate-800 font-bold">{`The Azure Function took ${data.metadata.executionTimeMs} ms to run.`}</p>
            )}
            <button className="p-4 bg-gray-300 border-2 border-gray-500 rounded-xl" onClick={loadData}>Refresh</button>
          </div>
        </Card>
    </main>
    )
  }

  return (
    <main className="p-4 flex flex-row gap-2 w-full justify-center">
      <div className="w-full flex flex-col max-w-2xl gap-2 ">
        <Card>
          <div className="flex flex-col gap-2">
            <p className="text-slate-800 font-bold">{`The Azure Function took ${data.metadata.executionTimeMs} ms to run.`}</p>
            <button className="p-4 bg-gray-300 border-2 border-gray-500 rounded-xl" onClick={loadData}>Refresh</button>
          </div>
        </Card>
        <Card title={"Recipes by Diet Type"}>
          <PieGraph data={data.data.DietCounts}/>
        </Card>
        <Card title={"Cuisine Coentration by Diet Type"}>
          <ScatterGraph data={data.data.CusineAmounts} />
        </Card>
      </div>
      <div>
        <div className="flex flex-col max-w-2xl gap-2 ">
        <Card title={"Diet Types"}>
        <div  className="flex flex-row justify-center items-center gap-2">
          {allTypes.map((o)=>{
            return (
              <button
              key={o}
              onClick={()=>setDietSelected(o)}
              className={"p-4 bg-gray-300 border-2 border-gray-500 rounded-xl font-semibold " + (o == dietSelected ? "border-slate-500 bg-slate-800 text-slate-100" : "")}
              >
                {o}
              </button>
            )
          })}
        </div>
      </Card>
      {dietSelected != "All" && (
        <Card title={`Graph of Macronutrients`}>
          <BarGraph data={graph} />
        </Card>
      )}
      <Card title={`Search Recipes`}>
        <div className="flex flex-col w-full mb-4 border-b-2 border-slate-300 py-4 items-center">
          <input
            type="text"
            placeholder="Search Diets"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-sm bg-slate-100"
          />
        </div>
        <div className="flex flex-col gap-2">
          {paginatedData.map((i)=>(<DietItemRow key={i.Recipe_name} itemRow={i}/>))}
        </div>
        {totalPages > 1 && (
          <div className="flex flex-row justify-center items-center gap-2">
            <button
            onClick={()=>setCurrentPage((prev)=>Math.max(prev - 1, 1))}
            disabled={currentPage == 1}
            className={"p-4 bg-gray-300 border-2 border-gray-500 rounded-xl font-semibold " + (currentPage == 1 ? "opacity-50" : "")}
            >
              {"<"}
            </button>
            <p className="text-slate-800 font-bold">{currentPage}</p>
            <button
            onClick={()=>setCurrentPage((prev)=>Math.min(prev + 1, totalPages))}
            disabled={currentPage == totalPages}
            className={"p-4 bg-gray-300 border-2 border-gray-500 rounded-xl font-semibold " + (currentPage == totalPages ? "opacity-50" : "")}
            >
              {">"}
            </button>
          </div>
        )}
      </Card>
      </div>
      </div>
    </main>
  );
}
