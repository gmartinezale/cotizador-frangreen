"use client";

import React, { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Header from "@/components/layouts/header";
import Sidebar from "@/components/layouts/sidebar";

interface Props {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: Props) {
  const pathname = usePathname();
  const [toggleOpen, setToggleOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPathname, setLastPathname] = useState(pathname);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  // Close the mobile menu after a route change (including back/forward).
  // Adjusting state here, instead of in an effect that also depends on
  // `mobileOpen`, keeps the menu from closing the moment it opens.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setMobileOpen(false);
  }

  return (
    <div className="min-h-dvh bg-gray-50 dark:bg-[#1a1a1a]">
      <Header
        setToggleOpen={setToggleOpen}
        toggleOpen={toggleOpen}
        setMobileOpen={setMobileOpen}
        mobileOpen={mobileOpen}
        mobileToggleRef={mobileToggleRef}
      />
      <div className="flex pt-16">
        <Sidebar
          toggleOpen={toggleOpen}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          mobileToggleRef={mobileToggleRef}
        />
      </div>
      <main
        className={`${
          toggleOpen ? "lg:ml-64" : "lg:ml-16"
        } transition-[margin] duration-200 ease-in-out p-4 sm:p-6 min-h-[calc(100dvh-4rem)] pb-24 lg:pb-6`}
      >
        <div className="mx-auto max-w-[1600px]">{children}</div>
      </main>
    </div>
  );
}
