import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import TimesheetList from './pages/TimesheetList'
import TimesheetForm from './pages/TimesheetForm'
import Projects from './pages/Projects'
import Contractors from './pages/Contractors'
import ContractorCreate from './pages/ContractorCreate'
import ContractorDetail from './pages/ContractorDetail'
import Employees from './pages/Employees'
import EmployeeCreate from './pages/EmployeeCreate'
import EmployeeDetail from './pages/EmployeeDetail'
import Companies from './pages/Companies'
import Reports from './pages/Reports'
import PayClasses from './pages/PayClasses'
import TradeClasses from './pages/TradeClasses'
import TradeRates from './pages/TradeRates'
import Assets from './pages/Assets'
import AssetTimesheetList from './pages/AssetTimesheetList'
import AssetTimesheetForm from './pages/AssetTimesheetForm'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/timesheets" element={<TimesheetList />} />
        <Route path="/timesheets/new" element={<TimesheetForm />} />
        <Route path="/timesheets/:id/edit" element={<TimesheetForm />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/contractors" element={<Contractors />} />
        <Route path="/contractors/new" element={<ContractorCreate />} />
        <Route path="/contractors/:id" element={<ContractorDetail />} />
        <Route path="/contractors/:id/edit" element={<ContractorDetail />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/employees/new" element={<EmployeeCreate />} />
        <Route path="/employees/:id" element={<EmployeeDetail />} />
        <Route path="/employees/:id/edit" element={<EmployeeDetail />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/pay-classes" element={<PayClasses />} />
        <Route path="/trade-classes" element={<TradeClasses />} />
        <Route path="/trade-rates" element={<TradeRates />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/asset-timesheets" element={<AssetTimesheetList />} />
        <Route path="/asset-timesheets/new" element={<AssetTimesheetForm />} />
        <Route path="/asset-timesheets/:id/edit" element={<AssetTimesheetForm />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </Layout>
  )
}

export default App
