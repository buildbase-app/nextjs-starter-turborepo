"use client";

import Link from "next/link";
import { Button } from "@cms/ui/button";
import { Routes } from "@/data/routes";

export const GoToHomeButton = () => {
  return (
    <Link href={Routes.root}>
      <Button>Go to Home</Button>
    </Link>
  );
};
