import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MainPage from "./components/MainPage";
import { getCurrentUser } from "./actions/auth";
import LogoutButton from "./components/LogoutButton";

async function AuthenticatedHome() {
  const username = await getCurrentUser();

  if (!username) {
    redirect("/auth");
  }

  return (
  <div className="flex flex-col items-center w-full">
    <div className="flex w-2xl justify-between">
      <LogoutButton/>
      <div className="flex items-center">
        <div className="w-10 h-10 bg-slate-700 rounded-full border-2 border-slate-200 flex justify-center items-center">
          <p className="font-semibold text-center text-slate-200">{username[0]}</p>
        </div>
        <p className="p-4 rounded-xl font-semibold text-center">{username}</p>
      </div>
    </div>
    <MainPage />
  </div>);
}

export default function Home() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <AuthenticatedHome />
    </Suspense>
  );
}