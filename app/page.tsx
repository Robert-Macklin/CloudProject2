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