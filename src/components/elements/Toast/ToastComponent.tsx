"use client";
import React, {
  useState,
  createContext,
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { Transition } from "@headlessui/react";
import { CheckCircleIcon, XMarkIcon } from "@heroicons/react/24/outline";

interface ToastContextType {
  showToast: (success: boolean, title: string, subtitle?: string) => void;
}

export const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
});

export const ToastProvider = ({ children }: { children: any }) => {
  const [showToastState, setShowToastState] = useState(false);

  const [toastSuccess, setToastSuccess] = useState(true);
  const [toastTitle, setToastTitle] = useState("");
  const [toastSubtitle, setToastSubtitle] = useState("");

  const dismissTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const clearDismissTimeout = useCallback(() => {
    if (dismissTimeout.current) {
      clearTimeout(dismissTimeout.current);
      dismissTimeout.current = undefined;
    }
  }, []);

  useEffect(() => clearDismissTimeout, [clearDismissTimeout]);

  const showToast = useCallback(
    (success: boolean, title: string, subtitle = "") => {
      clearDismissTimeout();
      setToastTitle(title);
      setToastSubtitle(subtitle);
      setToastSuccess(success);
      setShowToastState(true);

      dismissTimeout.current = setTimeout(() => {
        setShowToastState(false);
        dismissTimeout.current = undefined;
      }, 3000);
    },
    [clearDismissTimeout],
  );

  const toastContextValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={toastContextValue}>
      {children}
      <div
        className="fixed right-2 top-10 flex w-64 shrink-0"
        style={{ zIndex: 1000 }} // Needed to be able to show toast over modal
      >
        <Transition
          show={showToastState}
          as={Fragment}
          enter="transform ease-out duration-300 transition"
          enterFrom="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
          enterTo="translate-y-0 opacity-100 sm:translate-x-0"
          leave="transition ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="pointer-events-auto w-full max-w-sm overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-black ring-opacity-5">
            <div className="p-4">
              <div className="flex items-start">
                <div className="shrink-0">
                  {toastSuccess ? (
                    <CheckCircleIcon
                      className="h-6 w-6 text-green-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XMarkIcon
                      className="h-6 w-6 text-red-400"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="ml-3 w-0 flex-1 pt-0.5">
                  <p className="text-sm font-medium text-gray-900">
                    {toastTitle}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">{toastSubtitle}</p>
                </div>
                <div className="ml-4 flex shrink-0">
                  <button
                    type="button"
                    className="inline-flex rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                    onClick={() => {
                      clearDismissTimeout();
                      setShowToastState(false);
                    }}
                  >
                    <span className="sr-only">Close</span>
                    <XMarkIcon className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </ToastContext.Provider>
  );
};
