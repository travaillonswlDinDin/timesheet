import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import TimesheetList from './pages/TimesheetList'
import TimesheetForm from './pages/TimesheetForm'
import Projects from './pages/Projects'
import Employees from './pages/Employees'
import Companies from './pages/Companies'
import Reports from './pages/Reports'
import PayClasses from './pages/PayClasses'
import TradeClasses from './pages/TradeClasses'
import TradeRates from './pages/TradeRates'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/timesheets" element={<TimesheetList />} />
        <Route path="/timesheets/new" element={<TimesheetForm />} />
        <Route path="/timesheets/:id/edit" element={<TimesheetForm />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/pay-classes" element={<PayClasses />} />
        <Route path="/trade-classes" element={<TradeClasses />} />
        <Route path="/trade-rates" element={<TradeRates />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </Layout>
  )
}

export default App
