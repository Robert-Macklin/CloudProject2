'use client'
import Image from "next/image";
import Card from "./components/Card";
import { useEffect, useMemo, useState } from "react";
import { averageRow, dietData } from "./apicall/get-cvs/route";
import DietItemRow from "./components/DietItemRow";
import BarGraph from "./components/BarGraph";
import PieGraph from "./components/PieGraph";
import ScatterPlot from "./components/ScatterPlot";
import ScatterGraph from "./components/ScatterPlot";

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
        setLoading(true)
        setError("");
        const res = await fetch("/apicall/get-cvs");

        if (!res.ok) throw new Error('Failed to load data from blob.');

        const json: dietData = await res.json()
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
              className={"p-4 bg-gray-300 border-2 border-gray-500 rounded-xl " + (o == dietSelected ? "border-slate-500 bg-slate-800 text-slate-100" : "")}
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
            className={"p-4 bg-gray-300 border-2 border-gray-500 rounded-xl " + (currentPage == 1 ? "opacity-50" : "")}
            >
              {"<"}
            </button>
            <p className="text-slate-800 font-bold">{currentPage}</p>
            <button
            onClick={()=>setCurrentPage((prev)=>Math.min(prev + 1, totalPages))}
            disabled={currentPage == totalPages}
            className={"p-4 bg-gray-300 border-2 border-gray-500 rounded-xl " + (currentPage == totalPages ? "opacity-50" : "")}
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
