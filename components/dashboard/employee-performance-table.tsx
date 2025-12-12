"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ArrowUpDown, Search, Users, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

// Interface matching our API response
interface EmployeeData {
  username: string
  role: string
  tasksCompleted: number
  totalWorkValue: number
}

type SortField = "username" | "role" | "tasksCompleted" | "totalWorkValue"
type SortDirection = "asc" | "desc"

export function EmployeePerformanceTable() {
  const [data, setData] = useState<EmployeeData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<SortField>("totalWorkValue")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  // Fetch Real Data on Mount
  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/analytics/employee-performance")
        if (!res.ok) throw new Error("Failed to fetch data")
        const result = await res.json()
        setData(result)
      } catch (err) {
        console.error(err)
        setError("Failed to load employee data")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value)
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("desc")
    }
  }

  // Filter and Sort Logic applied to Real Data
  const filteredAndSortedData = data
    .filter(
      (emp) =>
        emp.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.role && emp.role.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }
      return sortDirection === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number)
    })

  const getRoleBadgeClass = (role: string) => {
    if (!role) return "bg-gray-100 text-gray-600"
    const r = role.toLowerCase()
    if (r.includes("senior") || r.includes("manager") || r.includes("head"))
      return "bg-primary/10 text-primary border-primary/20"
    if (r.includes("designer")) return "bg-purple-50 text-purple-700 border-purple-100"
    if (r.includes("developer")) return "bg-blue-50 text-blue-700 border-blue-100"
    return "bg-muted text-muted-foreground border-border"
  }

  // Get current month name for the title
  const currentMonthName = new Date().toLocaleString('default', { month: 'long' })

  return (
    <Card className="border-border card-shadow h-full flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <div>
              {/* Updated Title to reflect Monthly Data */}
              <CardTitle className="text-base font-semibold">Monthly Employee Performance</CardTitle>
              <p className="text-xs text-muted-foreground">Work generated in {currentMonthName}</p>
            </div>
          </div>
          <div className="relative w-full sm:w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0 flex-1">
        {loading ? (
          <div className="flex items-center justify-center h-[300px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-[300px] text-red-500 gap-2">
            <AlertCircle className="h-6 w-6" />
            <p className="text-sm">{error}</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-xs font-semibold">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("username")} className="p-0 h-auto font-semibold text-xs hover:bg-transparent">
                        Employee <ArrowUpDown className="ml-1.5 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("role")} className="p-0 h-auto font-semibold text-xs hover:bg-transparent">
                        Role <ArrowUpDown className="ml-1.5 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("tasksCompleted")} className="p-0 h-auto font-semibold text-xs hover:bg-transparent">
                        Tasks <ArrowUpDown className="ml-1.5 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleSort("totalWorkValue")} className="p-0 h-auto font-semibold text-xs hover:bg-transparent">
                        Generated <ArrowUpDown className="ml-1.5 h-3 w-3" />
                      </Button>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedData.length === 0 ? (
                     <TableRow>
                       <TableCell colSpan={4} className="text-center h-24 text-muted-foreground">
                         No performance data found for {currentMonthName}.
                       </TableCell>
                     </TableRow>
                  ) : (
                    filteredAndSortedData.map((employee) => (
                      <TableRow key={employee.username} className="group hover:bg-muted/50">
                        <TableCell className="font-medium text-sm">{employee.username}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] font-medium truncate max-w-[150px] ${getRoleBadgeClass(employee.role)}`}>
                            {employee.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-sm tabular-nums">{employee.tasksCompleted}</TableCell>
                        <TableCell className="text-right font-semibold text-sm text-emerald-600 tabular-nums">
                          {formatCurrency(employee.totalWorkValue)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            
            <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/10 mt-auto">
              <span className="text-xs text-muted-foreground">
                {filteredAndSortedData.length} active employees
              </span>
              <span className="text-xs font-semibold">
                Total: {formatCurrency(filteredAndSortedData.reduce((acc, emp) => acc + emp.totalWorkValue, 0))}
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}