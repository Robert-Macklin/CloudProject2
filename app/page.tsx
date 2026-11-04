import Image from "next/image";
import Card from "./components/Card";

export default function Home() {
  return (
    <main className="p-4 flex flex-col gap-2">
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
