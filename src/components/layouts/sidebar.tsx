"use client";

import {
  ChartPieIcon,
  WrenchScrewdriverIcon,
  ChevronDownIcon,
  ClipboardDocumentCheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import { Accordion, AccordionItem, Button } from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

interface ISidebarProps {
  toggleOpen?: boolean;
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
  /** Header button that gets focus back when the mobile drawer closes. */
  mobileToggleRef?: RefObject<HTMLButtonElement | null>;
}

const naviItems = [
  {
    icon: ChartPieIcon,
    name: "Dashboard",
    url: "/admin",
  },
  {
    icon: ClipboardDocumentCheckIcon,
    name: "Cotizador",
    url: "/admin/quoter",
  },
  {
    icon: WrenchScrewdriverIcon,
    name: "Mantenedores",
    url: "#",
    insider: true,
    children: [
      {
        name: "Productos",
        url: "/admin/products",
      },
      {
        name: "Configuraciones",
        url: "/admin/settings",
      },
    ],
  },
];

interface NavContentProps {
  pathname: string;
  toggleOpen: boolean;
  mobileOpen: boolean;
  onNavigate?: () => void;
}

function NavContent({
  pathname,
  toggleOpen,
  mobileOpen,
  onNavigate,
}: NavContentProps) {
  return (
    <nav className="flex-1 px-3 space-y-1">
      <ul className="pb-2 space-y-1">
        {naviItems.map((item) => {
          if (item.insider && item.children) {
            const isChildActive = item.children.some(
              (child) => child.url === pathname,
            );

            return (
              <li key={item.url}>
                {toggleOpen || mobileOpen ? (
                  <Accordion
                    className="px-0"
                    defaultExpandedKeys={isChildActive ? [item.url] : []}
                  >
                    <AccordionItem
                      key={item.url}
                      aria-label={item.name}
                      title={
                        <div className="flex items-center gap-3">
                          <item.icon className="w-5 h-5 text-default-500" />
                          <span className="text-sm font-medium">
                            {item.name}
                          </span>
                        </div>
                      }
                      indicator={<ChevronDownIcon className="w-4 h-4" />}
                      classNames={{
                        trigger:
                          "py-2 hover:bg-gray-100 dark:hover:bg-gray-800/50 rounded-lg transition-colors",
                        title: "text-gray-700 dark:text-gray-300",
                      }}
                    >
                      <ul className="space-y-1 ml-8">
                        {item.children.map((child) => (
                          <li key={child.url}>
                            <Link
                              href={child.url}
                              onClick={onNavigate}
                              className={`flex items-center px-3 py-2 text-sm rounded-lg transition-colors ${
                                child.url === pathname
                                  ? "bg-blue-600 text-white font-medium shadow-sm"
                                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-200"
                              }`}
                            >
                              {child.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </AccordionItem>
                  </Accordion>
                ) : (
                  <button
                    type="button"
                    className="flex items-center justify-center w-full p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-colors"
                    title={item.name}
                  >
                    <item.icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  </button>
                )}
              </li>
            );
          }

          return (
            <li key={item.url}>
              <Link
                href={item.url}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  item.url === pathname
                    ? "bg-blue-600 text-white font-medium shadow-sm"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50"
                }`}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {(toggleOpen || mobileOpen) && (
                  <span className="text-sm font-medium">{item.name}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Sidebar({
  toggleOpen = true,
  mobileOpen = false,
  setMobileOpen,
  mobileToggleRef,
}: ISidebarProps) {
  const pathname = usePathname();
  // useSyncExternalStore returns false on server, true on client — without extra renders
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const mobileAsideRef = useRef<HTMLElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const wasMobileOpen = useRef(false);

  // Route changes close the drawer in AdminLayout; links also close it here so
  // tapping the current page's link closes it too.
  const closeMobile = () => setMobileOpen?.(false);

  // Move focus into the drawer when it opens and back to the menu button when
  // it closes, so keyboard users are not left on content hidden by `inert`.
  useEffect(() => {
    if (mobileOpen) {
      mobileCloseRef.current?.focus({ preventScroll: true });
    } else if (wasMobileOpen.current) {
      const active = document.activeElement;
      if (
        !active ||
        active === document.body ||
        mobileAsideRef.current?.contains(active)
      ) {
        mobileToggleRef?.current?.focus({ preventScroll: true });
      }
    }
    wasMobileOpen.current = mobileOpen;
  }, [mobileOpen, mobileToggleRef]);

  // Close mobile sidebar on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileOpen && setMobileOpen) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileOpen, setMobileOpen]);

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile sidebar — only rendered client-side to avoid react-aria hydration mismatch from duplicate NavContent */}
      {mounted && (
        <>
          {/* Mobile overlay */}
          {mobileOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              onClick={closeMobile}
              aria-hidden="true"
            />
          )}

          {/* Mobile sidebar */}
          <aside
            id="mobile-sidebar"
            ref={mobileAsideRef}
            inert={!mobileOpen}
            className={`fixed top-0 left-0 z-50 h-full w-72 bg-white dark:bg-[#232323] border-r border-gray-200 dark:border-gray-800 transform transition-transform duration-300 ease-in-out lg:hidden ${
              mobileOpen ? "translate-x-0" : "-translate-x-full"
            }`}
            aria-label="Menú de navegación"
          >
            {/* Mobile header */}
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-800">
              <Link
                href="/admin/"
                onClick={closeMobile}
                className="flex min-w-0 items-center gap-2 rounded-lg"
              >
                <div className="w-8 h-8 shrink-0 rounded-lg overflow-hidden">
                  <Image
                    src="/logo.png"
                    alt=""
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="truncate text-base font-bold text-gray-900 dark:text-white">
                  Cotizador Fran Green
                </span>
              </Link>
              <Button
                ref={mobileCloseRef}
                isIconOnly
                variant="light"
                size="sm"
                onPress={closeMobile}
                aria-label="Cerrar menú"
              >
                <XMarkIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </Button>
            </div>

            {/* Mobile nav content */}
            <div className="flex flex-col flex-1 pt-4 pb-4 overflow-y-auto">
              <NavContent
                pathname={pathname}
                toggleOpen={toggleOpen}
                mobileOpen={mobileOpen}
                onNavigate={closeMobile}
              />
            </div>
          </aside>
        </>
      )}

      {/* Desktop sidebar */}
      <aside
        id="sidebar"
        className={`fixed top-0 left-0 z-20 flex-col shrink-0 hidden ${
          toggleOpen ? "w-64" : "w-16"
        } h-full pt-16 font-normal duration-200 lg:flex transition-[width] border-r border-gray-200 dark:border-gray-800`}
        aria-label="Sidebar"
      >
        <div className="relative flex flex-col flex-1 min-h-0 pt-0 bg-white dark:bg-[#232323] transition-colors duration-200 ease-in-out">
          <div className="flex flex-col flex-1 pt-5 pb-4 overflow-y-auto">
            <NavContent
              pathname={pathname}
              toggleOpen={toggleOpen}
              mobileOpen={mobileOpen}
            />
          </div>
        </div>
      </aside>
    </>
  );
}
