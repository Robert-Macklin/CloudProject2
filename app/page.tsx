'use client'
import Image from "next/image";
import Card from "./components/Card";
import { useEffect, useMemo, useState } from "react";
import { dietData } from "./api/get-cvs/route";
import DietItemRow from "./components/DietItemRow";

export default function Home() {
  const [data,setData] = useState<dietData|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState<string|null>();
  
  //Pages
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  const filteredData = useMemo(() => {
    if (!data) return [];

    if (!searchQuery.trim()) return data.data.RawData;

    const query = searchQuery.toLowerCase();
    return data.data.RawData.filter((row) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(query)
      )
    );
  }, [data, searchQuery]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  useEffect(()=>{
    async function loadData() {
      try {
        setError("");
        const res = await fetch("/api/get-cvs");

        if (!res.ok) throw new Error('Failed to load data from blob.');

        const json: dietData = await res.json()
        setData(json);
        console.log(json);
      }
      catch (err) {
        setError(err instanceof Error? err.message : "Something went wrong.");
      }
      finally {
        setLoading(false)
      }
    };

    loadData();
  },[])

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
    <main className="p-4 flex flex-col gap-2">
      <Card>
        <p>{`The backend took ${data.metadata.executionTimeMs} ms to run.`}</p>
      </Card>
      <Card title={"Graphs"}>
        <div></div>
      </Card>
      <Card title={"Averages"}>
        <div></div>
      </Card>
      <Card title={"Search"}>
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
    </main>
  );
}
