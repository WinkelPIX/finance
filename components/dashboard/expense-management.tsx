"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { useExpenses, type Expense, type ExpenseCategory } from "@/contexts/expense-context"
import { Plus, Pencil, Trash2, RefreshCw, Search, ChevronLeft, ChevronRight, Bell, BellOff, Loader2 } from "lucide-react"

interface ExpenseManagementProps {
  showAddDialog: boolean
  setShowAddDialog: (show: boolean) => void
}

const categoryColors: Record<ExpenseCategory, string> = {
  Subscription: "bg-violet-100 text-violet-700 border-violet-200",
  Courier: "bg-amber-100 text-amber-700 border-amber-200",
  Utilities: "bg-blue-100 text-blue-700 border-blue-200",
  "Office Supplies": "bg-emerald-100 text-emerald-700 border-emerald-200",
  Marketing: "bg-pink-100 text-pink-700 border-pink-200",
  Travel: "bg-cyan-100 text-cyan-700 border-cyan-200",
  Maintenance: "bg-orange-100 text-orange-700 border-orange-200",
  Other: "bg-slate-100 text-slate-700 border-slate-200",
}

export function ExpenseManagement({ showAddDialog, setShowAddDialog }: ExpenseManagementProps) {
  // 1. Destructure loading from context
  const { expenses, addExpense, updateExpense, deleteExpense, categories, loading } = useExpenses()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | "all">("all")
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 6
  const [isSubmitting, setIsSubmitting] = useState(false) // Local loading state for form

  const [formData, setFormData] = useState({
    name: "",
    category: "Subscription" as ExpenseCategory,
    amount: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
    recurring: false,
    recurringInterval: "monthly" as "monthly" | "quarterly" | "yearly",
    reminderEnabled: true,
    reminderDaysBefore: 3,
  })

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch = expense.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = filterCategory === "all" || expense.category === filterCategory
    return matchesSearch && matchesCategory
  })

  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage)
  const paginatedExpenses = filteredExpenses.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value)
  }

  const handleSubmit = async () => {
    if (!formData.name || !formData.amount) return

    setIsSubmitting(true) // Start loading

    const expenseData = {
      name: formData.name,
      category: formData.category,
      amount: Number(formData.amount),
      date: formData.date,
      description: formData.description,
      recurring: formData.recurring,
      recurringInterval: formData.recurring ? formData.recurringInterval : undefined,
      reminderEnabled: formData.recurring ? formData.reminderEnabled : false,
      reminderDaysBefore: formData.recurring ? formData.reminderDaysBefore : undefined,
    }

    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, expenseData)
      } else {
        await addExpense(expenseData)
      }
      resetForm()
    } catch (error) {
      console.error("Failed to save expense", error)
    } finally {
      setIsSubmitting(false) // Stop loading
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      category: "Subscription",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      description: "",
      recurring: false,
      recurringInterval: "monthly",
      reminderEnabled: true,
      reminderDaysBefore: 3,
    })
    setEditingExpense(null)
    setShowAddDialog(false)
  }

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense)
    // Ensure date is formatted for input type="date" (YYYY-MM-DD)
    const dateStr = new Date(expense.date).toISOString().split("T")[0]
    
    setFormData({
      name: expense.name,
      category: expense.category,
      amount: expense.amount.toString(),
      date: dateStr,
      description: expense.description || "",
      recurring: expense.recurring,
      recurringInterval: expense.recurringInterval || "monthly",
      reminderEnabled: expense.reminderEnabled ?? true,
      reminderDaysBefore: expense.reminderDaysBefore ?? 3,
    })
    setShowAddDialog(true)
  }

  const toggleReminder = async (expense: Expense) => {
    await updateExpense(expense.id, { reminderEnabled: !expense.reminderEnabled })
  }

  const handleDelete = async (id: string) => {
      if(confirm("Are you sure you want to delete this expense?")) {
          await deleteExpense(id)
      }
  }

  return (
    <>
      <Card className="border-border card-shadow h-full flex flex-col">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base font-semibold">Expense Management</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search expenses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-8 w-[180px] text-sm"
                />
              </div>
              <Select value={filterCategory} onValueChange={(v) => setFilterCategory(v as ExpenseCategory | "all")}>
                <SelectTrigger className="h-8 w-[130px] text-sm">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" className="h-8 gap-1.5" onClick={() => setShowAddDialog(true)}>
                <Plus className="w-3.5 h-3.5" />
                Add
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-0 flex-1">
          {/* 2. Loading State Handling */}
          {loading ? (
             <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
                <p className="text-sm">Loading expenses...</p>
             </div>
          ) : (
             <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-xs font-semibold">Name</TableHead>
                      <TableHead className="text-xs font-semibold">Category</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Amount</TableHead>
                      <TableHead className="text-xs font-semibold">Date</TableHead>
                      <TableHead className="text-xs font-semibold">Type</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedExpenses.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-sm">
                                No expenses found. Add one to get started.
                            </TableCell>
                        </TableRow>
                    ) : (
                        paginatedExpenses.map((expense) => (
                        <TableRow key={expense.id} className="group">
                            <TableCell className="font-medium text-sm">
                            <div className="flex items-center gap-2">
                                {expense.name}
                                {expense.recurring && (
                                <button
                                    onClick={() => toggleReminder(expense)}
                                    className="text-muted-foreground hover:text-foreground transition-colors"
                                    title={expense.reminderEnabled ? "Reminder enabled" : "Reminder disabled"}
                                >
                                    {expense.reminderEnabled ? (
                                    <Bell className="w-3.5 h-3.5 text-amber-500" />
                                    ) : (
                                    <BellOff className="w-3.5 h-3.5" />
                                    )}
                                </button>
                                )}
                            </div>
                            </TableCell>
                            <TableCell>
                            <Badge
                                variant="outline"
                                className={`text-[10px] font-medium ${categoryColors[expense.category]}`}
                            >
                                {expense.category}
                            </Badge>
                            </TableCell>
                            <TableCell className="text-right font-semibold text-sm">{formatCurrency(expense.amount)}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                            {new Date(expense.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                            </TableCell>
                            <TableCell>
                            {expense.recurring && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <RefreshCw className="w-3 h-3" />
                                <span className="capitalize">{expense.recurringInterval}</span>
                                </div>
                            )}
                            </TableCell>
                            <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(expense)}>
                                <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:text-destructive"
                                onClick={() => handleDelete(expense.id)}
                                >
                                <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                            </TableCell>
                        </TableRow>
                        ))
                    )}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-border mt-auto">
                  <p className="text-xs text-muted-foreground">
                    Showing {(currentPage - 1) * itemsPerPage + 1}-
                    {Math.min(currentPage * itemsPerPage, filteredExpenses.length)} of {filteredExpenses.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 bg-transparent"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(currentPage - 1)}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 bg-transparent"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(currentPage + 1)}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              )}
             </>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog
        open={showAddDialog}
        onOpenChange={(open) => {
          if (!open) resetForm()
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingExpense ? "Edit Expense" : "Add New Expense"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {/* Form Fields */}
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-sm">Expense Name</Label>
              <Input
                id="name"
                placeholder="e.g., AWS Hosting"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="category" className="text-sm">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData({ ...formData, category: v as ExpenseCategory })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="amount" className="text-sm">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="date" className="text-sm">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description" className="text-sm">Description (Optional)</Label>
              <Input
                id="description"
                placeholder="Brief description..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="recurring"
                  checked={formData.recurring}
                  onCheckedChange={(checked) => setFormData({ ...formData, recurring: checked as boolean })}
                />
                <Label htmlFor="recurring" className="text-sm font-normal">Recurring expense</Label>
              </div>

              {formData.recurring && (
                <div className="pl-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <Label className="text-sm text-muted-foreground min-w-[60px]">Interval</Label>
                    <Select
                      value={formData.recurringInterval}
                      onValueChange={(v) =>
                        setFormData({ ...formData, recurringInterval: v as "monthly" | "quarterly" | "yearly" })
                      }
                    >
                      <SelectTrigger className="h-8 flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="reminderEnabled"
                      checked={formData.reminderEnabled}
                      onCheckedChange={(checked) => setFormData({ ...formData, reminderEnabled: checked as boolean })}
                    />
                    <Label htmlFor="reminderEnabled" className="text-sm font-normal">Enable payment reminder</Label>
                  </div>

                  {formData.reminderEnabled && (
                    <div className="flex items-center gap-3">
                      <Label className="text-sm text-muted-foreground min-w-[60px]">Remind</Label>
                      <Select
                        value={formData.reminderDaysBefore.toString()}
                        onValueChange={(v) => setFormData({ ...formData, reminderDaysBefore: Number(v) })}
                      >
                        <SelectTrigger className="h-8 flex-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 day before</SelectItem>
                          <SelectItem value="2">2 days before</SelectItem>
                          <SelectItem value="3">3 days before</SelectItem>
                          <SelectItem value="5">5 days before</SelectItem>
                          <SelectItem value="7">7 days before</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetForm} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
               {isSubmitting ? (
                 <>
                   <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                   Saving...
                 </>
               ) : (
                 editingExpense ? "Update" : "Add Expense"
               )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}