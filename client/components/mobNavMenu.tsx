// Mobile navigation menu
'use client'
import Link from "next/link";
import { useEffect } from "react";
import { AiOutlineMenu, AiOutlineClose } from "react-icons/ai";
import { FiLogOut } from "react-icons/fi";
import type { NavLink } from "./nav";

interface MobNavProps {
  links: NavLink[]
  isLogged: boolean | null
  logout: (e: React.MouseEvent<HTMLElement>) => void
  setClicked: (arg0: boolean) => void
  clicked: boolean
}

// Renders the links and logout button
export default function MobNav({ links, isLogged, logout, setClicked, clicked }: MobNavProps) {
  // Closes the menu when the user scrolls
  useEffect(() => {
    // Closes the menu
    const handleScroll = () => setClicked(false);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [setClicked]);

  return (
    <>
      <div className="relative cursor-pointer mr-6 text-white lg:hidden flex justify-end items-center w-fit gap-8">
        <div onClick={() => setClicked(!clicked)}>
          {clicked ? <AiOutlineClose size={24} /> : <AiOutlineMenu size={24} />}
        </div>
        {clicked && (
          <div
            onClick={() => setClicked(false)}
            className="cursor-default w-full fixed right-0 left-0 bottom-0 top-[64px] z-30 bg-slate-900/40 backdrop-blur-sm"
          />
        )}
      </div>

      {clicked && (
        <div className="font-light flex flex-col gap-3 w-[75%] absolute right-4 top-full z-40 bg-white p-4 rounded-xl shadow-2xl">
          {links.map((l) => (
            <Link key={l.href} onClick={() => setClicked(false)} href={l.href} className="flex items-center gap-2 text-gray-700 text-lg hover:text-indigo-600">
              {l.icon}<span>{l.label}</span>
            </Link>
          ))}
          {isLogged && (
            <button onClick={logout} className="flex items-center gap-2 text-gray-700 text-lg hover:text-indigo-600 text-left cursor-pointer">
              <FiLogOut /><span>Log out</span>
            </button>
          )}
        </div>
      )}
    </>
  )
}
