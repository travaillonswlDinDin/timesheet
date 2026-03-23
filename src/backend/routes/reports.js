const express = require('express');
const { query, validationResult } = require('express-validator');
const TimesheetEntry = require('../../database/models/TimesheetEntry-sqlserver');
const Project = require('../../database/models/Project-sqlserver');
const Employee = require('../../database/models/Employee-sqlserver');

const router = express.Router();

// GET /api/reports/employee/:employeeId - Generate employee timesheet report
router.get('/employee/:employeeId', [
  query('startDate').isISO8601().withMessage('Valid start date is required'),
  query('endDate').isISO8601().withMessage('Valid end date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { startDate, endDate } = req.query;
    const reportData = await TimesheetEntry.getEmployeeReport(req.params.employeeId, startDate, endDate);
    
    // Calculate summary statistics
    const summary = {
      totalHours: reportData.reduce((sum, entry) => sum + parseFloat(entry.hours_worked), 0),
      totalCost: reportData.reduce((sum, entry) => sum + parseFloat(entry.cost), 0),
      totalEntries: reportData.length,
      billableHours: reportData.filter(entry => entry.is_billable).reduce((sum, entry) => sum + parseFloat(entry.hours_worked), 0),
      billableCost: reportData.filter(entry => entry.is_billable).reduce((sum, entry) => sum + parseFloat(entry.cost), 0)
    };

    // Group by project
    const projectBreakdown = reportData.reduce((acc, entry) => {
      const key = entry.project_name;
      if (!acc[key]) {
        acc[key] = {
          projectName: entry.project_name,
          projectCode: entry.project_code,
          hours: 0,
          cost: 0,
          entries: 0
        };
      }
      acc[key].hours += parseFloat(entry.hours_worked);
      acc[key].cost += parseFloat(entry.cost);
      acc[key].entries += 1;
      return acc;
    }, {});

    // Group by task type
    const taskTypeBreakdown = reportData.reduce((acc, entry) => {
      const key = entry.task_type;
      if (!acc[key]) {
        acc[key] = {
          taskType: key,
          hours: 0,
          cost: 0,
          entries: 0
        };
      }
      acc[key].hours += parseFloat(entry.hours_worked);
      acc[key].cost += parseFloat(entry.cost);
      acc[key].entries += 1;
      return acc;
    }, {});

    res.json({
      employeeId: req.params.employeeId,
      period: { startDate, endDate },
      summary,
      entries: reportData,
      projectBreakdown: Object.values(projectBreakdown),
      taskTypeBreakdown: Object.values(taskTypeBreakdown)
    });
  } catch (error) {
    console.error('Error generating employee report:', error);
    res.status(500).json({ error: 'Failed to generate employee report' });
  }
});

// GET /api/reports/project/:projectId - Generate project utilization report
router.get('/project/:projectId', [
  query('startDate').isISO8601().withMessage('Valid start date is required'),
  query('endDate').isISO8601().withMessage('Valid end date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { startDate, endDate } = req.query;
    const reportData = await TimesheetEntry.getProjectReport(req.params.projectId, startDate, endDate);
    
    // Calculate summary statistics
    const summary = {
      totalHours: reportData.reduce((sum, entry) => sum + parseFloat(entry.hours_worked), 0),
      totalCost: reportData.reduce((sum, entry) => sum + parseFloat(entry.cost), 0),
      totalEntries: reportData.length,
      uniqueEmployees: new Set(reportData.map(entry => entry.employee_id)).size,
      billableHours: reportData.filter(entry => entry.is_billable).reduce((sum, entry) => sum + parseFloat(entry.hours_worked), 0),
      billableCost: reportData.filter(entry => entry.is_billable).reduce((sum, entry) => sum + parseFloat(entry.cost), 0)
    };

    // Group by employee
    const employeeBreakdown = reportData.reduce((acc, entry) => {
      const key = entry.employee_id;
      if (!acc[key]) {
        acc[key] = {
          employeeId: entry.employee_id,
          firstName: entry.first_name,
          lastName: entry.last_name,
          employeeNumber: entry.employee_number,
          hours: 0,
          cost: 0,
          entries: 0
        };
      }
      acc[key].hours += parseFloat(entry.hours_worked);
      acc[key].cost += parseFloat(entry.cost);
      acc[key].entries += 1;
      return acc;
    }, {});

    // Group by task type
    const taskTypeBreakdown = reportData.reduce((acc, entry) => {
      const key = entry.task_type;
      if (!acc[key]) {
        acc[key] = {
          taskType: key,
          hours: 0,
          cost: 0,
          entries: 0
        };
      }
      acc[key].hours += parseFloat(entry.hours_worked);
      acc[key].cost += parseFloat(entry.cost);
      acc[key].entries += 1;
      return acc;
    }, {});

    res.json({
      projectId: req.params.projectId,
      period: { startDate, endDate },
      summary,
      entries: reportData,
      employeeBreakdown: Object.values(employeeBreakdown),
      taskTypeBreakdown: Object.values(taskTypeBreakdown)
    });
  } catch (error) {
    console.error('Error generating project report:', error);
    res.status(500).json({ error: 'Failed to generate project report' });
  }
});

// GET /api/reports/payroll - Generate payroll report
router.get('/payroll', [
  query('startDate').isISO8601().withMessage('Valid start date is required'),
  query('endDate').isISO8601().withMessage('Valid end date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { startDate, endDate } = req.query;
    
    // Get all employees with their timesheet entries for the period
    const employees = await Employee.getSummary();
    const payrollData = [];

    for (const employee of employees) {
      const employeeReport = await TimesheetEntry.getEmployeeReport(employee.employee_id, startDate, endDate);
      
      if (employeeReport.length > 0) {
        const totalHours = employeeReport.reduce((sum, entry) => sum + parseFloat(entry.hours_worked), 0);
        const regularHours = Math.min(totalHours, 40); // Assuming 40 hour work week
        const overtimeHours = Math.max(0, totalHours - 40);
        const regularPay = regularHours * employee.hourly_rate;
        const overtimePay = overtimeHours * employee.hourly_rate * 1.5; // 1.5x overtime rate
        const grossPay = regularPay + overtimePay;

        payrollData.push({
          employeeId: employee.employee_id,
          firstName: employee.first_name,
          lastName: employee.last_name,
          employeeNumber: employee.employee_number,
          department: employee.department,
          hourlyRate: employee.hourly_rate,
          totalHours,
          regularHours,
          overtimeHours,
          regularPay,
          overtimePay,
          grossPay
        });
      }
    }

    const summary = {
      totalEmployees: payrollData.length,
      totalHours: payrollData.reduce((sum, emp) => sum + emp.totalHours, 0),
      totalRegularHours: payrollData.reduce((sum, emp) => sum + emp.regularHours, 0),
      totalOvertimeHours: payrollData.reduce((sum, emp) => sum + emp.overtimeHours, 0),
      totalGrossPay: payrollData.reduce((sum, emp) => sum + emp.grossPay, 0)
    };

    res.json({
      period: { startDate, endDate },
      summary,
      employees: payrollData
    });
  } catch (error) {
    console.error('Error generating payroll report:', error);
    res.status(500).json({ error: 'Failed to generate payroll report' });
  }
});

// GET /api/reports/dashboard - Get dashboard metrics
router.get('/dashboard', async (req, res) => {
  try {
    const { period } = req.query;
    
    // Set default date range (last 30 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 30);

    // Get active projects count
    const activeProjects = await Project.getActiveProjects();
    
    // Get active employees count
    const activeEmployees = await Employee.findAll();
    const activeEmployeesCount = activeEmployees.filter(emp => emp.is_active).length;

    // Get recent timesheet entries
    const recentEntries = await TimesheetEntry.findAll({
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });

    // Calculate metrics
    const totalHours = recentEntries.reduce((sum, entry) => sum + parseFloat(entry.hours_worked), 0);
    const submittedEntries = recentEntries.filter(entry => entry.status === 'Submitted').length;
    const approvedEntries = recentEntries.filter(entry => entry.status === 'Approved').length;
    const pendingApprovals = recentEntries.filter(entry => entry.status === 'Submitted').length;

    // Get top projects by hours
    const projectHours = {};
    recentEntries.forEach(entry => {
      if (!projectHours[entry.project_name]) {
        projectHours[entry.project_name] = 0;
      }
      projectHours[entry.project_name] += parseFloat(entry.hours_worked);
    });

    const topProjects = Object.entries(projectHours)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([name, hours]) => ({ projectName: name, hours }));

    res.json({
      period: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
      },
      summary: {
        activeProjects: activeProjects.length,
        activeEmployees: activeEmployeesCount,
        totalHours,
        totalEntries: recentEntries.length,
        submittedEntries,
        approvedEntries,
        pendingApprovals
      },
      topProjects
    });
  } catch (error) {
    console.error('Error generating dashboard metrics:', error);
    res.status(500).json({ error: 'Failed to generate dashboard metrics' });
  }
});

module.exports = router;
