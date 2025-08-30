import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import './App.css';
import AuthSuccess from './pages/auth_success/auth_success';
import CreateRoom from './pages/create_room/create_room';
import GameRoom from './pages/game_room/game_room';
import Home from './pages/home/home';
import JoinRoom from './pages/join_room/join_room';
import Landing from './pages/landing/landing';
import Login from './pages/login/login';
import User from './pages/user/user';
import { SocketProvider } from './web_sockets/socketProvider';

function App() {
    return (
        <SocketProvider>
            <Router>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/auth/success" element={<AuthSuccess />} />
                    <Route path="/home" element={<Home />} />
                    <Route path="/create-room" element={<CreateRoom />} />
                    <Route path="/join" element={<JoinRoom />} />
                    <Route path="/user" element={<User />} />
                    <Route path="/game/:code" element={<GameRoom />} />
                </Routes>
            </Router>
        </SocketProvider>
    );
}

export default App;
