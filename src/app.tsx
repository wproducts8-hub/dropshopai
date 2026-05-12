import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import AppLayout from "@/components/AppLayout";

import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Assistant from "./pages/Assistant";
import Validator from "./pages/Validator";
import PageBuilder from "./pages/PageBuilder";
import Prompts from "./pages/Prompts";
import Images from "./pages/Images";
import Videos from "./pages/Videos";
import Audit from "./pages/Audit";
import Suppliers from "./pages/Suppliers";
import Growth from "./pages/Growth";
import Admin from "./pages/Admin";
import Projects from "./pages/Projects";
import AdminGate from "./components/AdminGate";
import { ToolGate } from "./components/ToolGate";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/assistant" element={<ToolGate toolKey="assistant"><Assistant /></ToolGate>} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/validator" element={<ToolGate toolKey="validator"><Validator /></ToolGate>} />
              <Route path="/page-builder" element={<ToolGate toolKey="page-builder"><PageBuilder /></ToolGate>} />
              <Route path="/prompts" element={<ToolGate toolKey="prompts"><Prompts /></ToolGate>} />
              <Route path="/images" element={<ToolGate toolKey="images"><Images /></ToolGate>} />
              <Route path="/videos" element={<ToolGate toolKey="videos"><Videos /></ToolGate>} />
              <Route path="/audit" element={<ToolGate toolKey="audit"><Audit /></ToolGate>} />
              <Route path="/suppliers" element={<ToolGate toolKey="suppliers"><Suppliers /></ToolGate>} />
              <Route path="/growth" element={<ToolGate toolKey="growth"><Growth /></ToolGate>} />
            </Route>

            <Route element={<ProtectedRoute adminOnly><AppLayout /></ProtectedRoute>}>
              <Route path="/admin" element={<AdminGate><Admin /></AdminGate>} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
