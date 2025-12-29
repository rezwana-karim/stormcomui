"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { UserNotificationBell } from "@/components/user-notification-bell"
import { SearchDialog } from "@/components/search-dialog"
import { Skeleton } from "@/components/ui/skeleton"

export function SiteHeader() {
  const [isMounted] = useState(() => typeof window !== 'undefined');

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        {isMounted ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <span className="font-medium">Acme Inc.</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem asChild>
                <a href="#">Acme Inc.</a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="#">Globex</a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="#">Initech</a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Skeleton className="h-8 w-24" aria-label="Loading organization selector" aria-busy="true" />
        )}
        <h1 className="text-base font-medium ml-2">Documents</h1>
        <div className="ml-auto flex items-center gap-2">
          {/* Global Search Dialog - Press ⌘K to open */}
          {isMounted ? <SearchDialog /> : <Skeleton className="h-8 w-8" aria-label="Loading search" aria-busy="true" />}
          {isMounted ? <UserNotificationBell /> : <Skeleton className="h-8 w-8" aria-label="Loading notifications" aria-busy="true" />}
          <Button variant="ghost" asChild size="sm" className="hidden sm:flex">
            <a
              href="https://github.com/shadcn-ui/ui/tree/main/apps/v4/app/(examples)/dashboard"
              rel="noopener noreferrer"
              target="_blank"
              className="dark:text-foreground"
            >
              GitHub
            </a>
          </Button>
        </div>
      </div>
    </header>
  )
}
