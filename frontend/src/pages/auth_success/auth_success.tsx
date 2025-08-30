import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserService } from '../../services/user_service';

const AuthSuccess: React.FC = () => {
    const navigate = useNavigate();

    useEffect(() => {
        // Set page title
        document.title = 'Iniciando sesión - Adiviname';

        // Handle OAuth callback by extracting token from URL
        const token = UserService.handleOAuthCallback();

        if (token) {
            console.log('Login successful!');
            // Redirect to home page after successful authentication
            navigate('/home');
        } else {
            console.error('No token found in callback');
            // Redirect back to login if no token found
            navigate('/login');
        }
    }, [navigate]);

    return (
        <div
            style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100vh',
                backgroundColor: '#f5f5f5',
            }}
        >
            <div
                style={{
                    padding: '2rem',
                    backgroundColor: 'white',
                    borderRadius: '1rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    textAlign: 'center',
                }}
            >
                <h2>Procesando el inicio de sesión...</h2>
                <p>Por favor esperá mientras completamos tu autenticación.</p>
            </div>
        </div>
    );
};

export default AuthSuccess;
