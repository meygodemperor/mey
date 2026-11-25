"use client"

import { useMatches, Link } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

interface RouteHandle {
  breadcrumb?: string
}

export function Breadcrumbs() {
  const matches = useMatches()

  const crumbs = matches
    .filter((match) => {
      const handle = match.handle as RouteHandle | undefined
      return handle?.breadcrumb
    })
    .map((match) => ({
      breadcrumb: (match.handle as RouteHandle).breadcrumb!,
      path: match.pathname,
    }))

  if (crumbs.length === 0) return null

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <BreadcrumbItem key={crumb.path}>
              {isLast ? (
                <BreadcrumbPage>{crumb.breadcrumb}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link to={crumb.path}>{crumb.breadcrumb}</Link>
                </BreadcrumbLink>
              )}
              {!isLast && (
                <BreadcrumbSeparator>
                  <ChevronRight className="h-3.5 w-3.5" />
                </BreadcrumbSeparator>
              )}
            </BreadcrumbItem>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
