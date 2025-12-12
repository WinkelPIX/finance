import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/mongodb";
import { models, model, Schema } from "mongoose";

// Define schemas loosely
const TaskSchema = new Schema({}, { strict: false });
const Task = models.Task || model("Task", TaskSchema, "tasks");

const EmployeeSchema = new Schema({}, { strict: false });
const Employee = models.Employee || model("Employee", EmployeeSchema, "employees");

export async function GET() {
  try {
    await connectToDB();

    const now = new Date();
    // Start of current month
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    // End of current month
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const performanceData = await Employee.aggregate([
      // 1. Start with Employees (so we get everyone, even with 0 work)
      {
        $match: {
          role: "Employee" // Filter by role as requested
        }
      },
      // 2. Join with Tasks for THIS MONTH only
      {
        $lookup: {
          from: "tasks",
          let: { empUsername: "$username" },
          pipeline: [
            {
              $addFields: {
                // Convert string date to object for filtering
                realDate: { $toDate: "$workGivenDate" }, // Using workGivenDate or createdAt
                numericAmount: { 
                  $convert: { input: "$paymentAmount", to: "double", onError: 0, onNull: 0 } 
                }
              }
            },
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$employeeId", "$$empUsername"] }, // Match Employee
                    { $eq: ["$taskStatus", "Completed"] },     // Only Completed
                    { $gte: ["$realDate", startOfMonth] },     // From Start of Month
                    { $lte: ["$realDate", endOfMonth] }        // To End of Month
                  ]
                }
              }
            }
          ],
          as: "monthlyTasks"
        }
      },
      // 3. Calculate Totals from the joined 'monthlyTasks' array
      {
        $project: {
          _id: 0,
          username: "$username",
          role: "$role", // Or use "$department" if you prefer
          tasksCompleted: { $size: "$monthlyTasks" },
          totalWorkValue: { $sum: "$monthlyTasks.numericAmount" }
        }
      },
      // 4. Sort by highest earner
      {
        $sort: { totalWorkValue: -1 }
      }
    ]);

    return NextResponse.json(performanceData);
  } catch (error) {
    console.error("Employee Performance API Error:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}