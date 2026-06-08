import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import AdasynSimulator from './pages/AdasynSimulator';
import BorderlineSimulator from './pages/BorderlineSimulator';
import SmoteTomekSimulator from './pages/SmoteTomekSimulator';
import SmoteNCSimulator from './pages/SmoteNCSimulator';
import './App.css';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/adasyn" element={<AdasynSimulator />} />
          <Route path="/borderline" element={<BorderlineSimulator />} />
          <Route path="/tomek" element={<SmoteTomekSimulator />} />
          <Route path="/categorical" element={<SmoteNCSimulator />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
