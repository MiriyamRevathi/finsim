import React, { useEffect, useState } from 'react';
import { AuthModal } from './components/auth/AuthModal';
import { LandingPage } from './components/landing/LandingPage';
import { AppShell } from './components/layout/AppShell';
import type { AuthUser } from './storage/localAuth';
import { useFinSimStore } from './store/useFinSimStore';
import type { WorkspaceId } from './types/finance';
import { AnalyticsWorkspace } from './workspaces/AnalyticsWorkspace';
import { BudgetWorkspace } from './workspaces/BudgetWorkspace';
import { CompoundInterestWorkspace } from './workspaces/CompoundInterestWorkspace';
import { DashboardWorkspace } from './workspaces/DashboardWorkspace';
import { DebtStudioWorkspace } from './workspaces/DebtStudioWorkspace';
import { EducationWorkspace } from './workspaces/EducationWorkspace';
import { InflationLabWorkspace } from './workspaces/InflationLabWorkspace';
import { InvestmentSimulatorWorkspace } from './workspaces/InvestmentSimulatorWorkspace';
import { LoansWorkspace } from './workspaces/LoansWorkspace';
import { MonteCarloWorkspace } from './workspaces/MonteCarloWorkspace';
import { NetWorthWorkspace } from './workspaces/NetWorthWorkspace';
import { PortfolioSimulatorWorkspace } from './workspaces/PortfolioSimulatorWorkspace';
import { ReportsWorkspace } from './workspaces/ReportsWorkspace';
import { RetirementWorkspace } from './workspaces/RetirementWorkspace';
import { SavingsGoalsWorkspace } from './workspaces/SavingsGoalsWorkspace';
import { ScenarioBuilderWorkspace } from './workspaces/ScenarioBuilderWorkspace';
import { SettingsWorkspace } from './workspaces/SettingsWorkspace';
import { TransactionsWorkspace } from './workspaces/TransactionsWorkspace';

export default function App() {
  const currentUser = useFinSimStore((s) => s.currentUser);
  const setCurrentUser = useFinSimStore((s) => s.setCurrentUser);
  const activeWorkspace = useFinSimStore((s) => s.activeWorkspace);
  const setActiveWorkspace = useFinSimStore((s) => s.setActiveWorkspace);
  const hydrated = useFinSimStore((s) => s.hydrated);
  const hydrate = useFinSimStore((s) => s.hydrate);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingDestination, setPendingDestination] = useState<{
    workspace: WorkspaceId;
    label: string;
  }>({ workspace: 'dashboard', label: 'FinSim Home Dashboard' });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const handleRequestEnter = (workspace: WorkspaceId, label: string) => {
    if (currentUser) {
      setActiveWorkspace(workspace);
      return;
    }
    setPendingDestination({ workspace, label });
    setAuthModalOpen(true);
  };

  const handleAuthenticated = (user: AuthUser) => {
    setCurrentUser(user);
    setActiveWorkspace(pendingDestination.workspace);
    setAuthModalOpen(false);
  };

  // Unauthenticated visitors see the vibrant Landing Page with Creative Posts.
  // Any attempt to enter FinSim or open a post's interactive lab prompts the Login Gate.
  if (!currentUser) {
    return (
      <>
        <LandingPage onRequestEnter={handleRequestEnter} />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={handleAuthenticated}
          destinationLabel={pendingDestination.label}
        />
      </>
    );
  }

  const renderWorkspace = () => {
    if (!hydrated) {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 bg-white border border-[#E7DCFA] rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-72 bg-white border border-[#E7DCFA] rounded-xl animate-pulse" />
        </div>
      );
    }

    switch (activeWorkspace) {
      case 'dashboard':
        return <DashboardWorkspace />;
      case 'budgets':
        return <BudgetWorkspace />;
      case 'transactions':
        return <TransactionsWorkspace />;
      case 'net-worth':
        return <NetWorthWorkspace />;
      case 'investments':
        return <InvestmentSimulatorWorkspace />;
      case 'compound-interest':
        return <CompoundInterestWorkspace />;
      case 'portfolio':
        return <PortfolioSimulatorWorkspace />;
      case 'monte-carlo':
        return <MonteCarloWorkspace />;
      case 'loans':
        return <LoansWorkspace />;
      case 'debt':
        return <DebtStudioWorkspace />;
      case 'retirement':
        return <RetirementWorkspace />;
      case 'savings':
        return <SavingsGoalsWorkspace />;
      case 'scenarios':
        return <ScenarioBuilderWorkspace />;
      case 'inflation':
        return <InflationLabWorkspace />;
      case 'analytics':
        return <AnalyticsWorkspace />;
      case 'education':
        return <EducationWorkspace />;
      case 'reports':
        return <ReportsWorkspace />;
      case 'settings':
        return <SettingsWorkspace />;
    }
  };

  return <AppShell>{renderWorkspace()}</AppShell>;
}
