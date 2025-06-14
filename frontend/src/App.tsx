import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import './App.css';
import AuthSuccess from './pages/auth_success/auth_success';
import GameRoom from './pages/game_room/game_room';
import JoinRoom from './pages/join_room/join_room';
import Landing from './pages/landing/landing';
import Login from './pages/login/login';
import { SocketProvider } from './web_sockets/socketProvider';

function App() {
  return (
    <SocketProvider>
      <Router>
        <Routes>
          <Route path='/' element={<Landing />} />
          <Route path='/login' element={<Login />} />
          <Route path='/auth/success' element={<AuthSuccess />} />
          <Route path='/join' element={<JoinRoom />} />
          <Route path='/game/:code' element={<GameRoom />} />
        </Routes>
      </Router>
    </SocketProvider>
  )
}

export default App
