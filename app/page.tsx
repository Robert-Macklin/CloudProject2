'use client'
import Image from "next/image";
import Card from "./components/Card";
import { useEffect, useState } from "react";
import { dietData } from "./api/get-cvs/route";

export default function Home() {
  const [data,setData] = useState<dietData|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState<string|null>();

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
        <div></div>
      </Card>
    </main>
  );
}
