
import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState
} from 'react';

import api, {
    setAuthToken,
    configureAuthHandlers,
    refreshAccessToken
} from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [accessToken, setAccessToken] = useState(null);
    const [businesses, setBusinesses] = useState([]);
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [loading, setLoading] = useState(true);

    // Prevent duplicate initial session restoration.
    const restoreStarted = useRef(false);

    function setToken(token) {
        setAccessToken(token);
        setAuthToken(token);
    }

    async function fetchBusinesses() {
        const response = await api.get('/business/my-businesses');

        const userBusinesses = response.data;

        setBusinesses(userBusinesses);

        setSelectedBusiness(previous => {
            if (!userBusinesses.length) return null;

            return (
                userBusinesses.find(
                    business => business.businessId === previous?.businessId
                ) || userBusinesses[0]
            );
        });

        return userBusinesses;
    }

    function selectBusiness(businessId) {
        const selected = businesses.find(
            business => business.businessId === businessId
        );

        if (selected) {
            setSelectedBusiness(selected);
        }
    }

    async function login(token) {
        setToken(token);

        try {
            await fetchBusinesses();
        } catch (error) {
            console.error('Failed to retrieve businesses:', error);
            setBusinesses([]);
            setSelectedBusiness(null);
        }
    }

    async function restoreSession() {
        try {
            // Uses the shared refresh function.
            // It cannot create a second refresh request if one is already running.
            await refreshAccessToken();

            await fetchBusinesses();

        } catch (error) {
            if (error.response?.status !== 401) {
                console.error(
                    'Session restoration failed:',
                    error.response?.data || error
                );
            }

            setAccessToken(null);
            setBusinesses([]);
            setSelectedBusiness(null);
            setAuthToken(null);

        } finally {
            setLoading(false);
        }
    }

    async function logout() {
        try {
            await api.post('/auth/logout');
        } catch (error) {
            console.error('Logout request failed:', error);
        } finally {
            setAccessToken(null);
            setBusinesses([]);
            setSelectedBusiness(null);
            setAuthToken(null);
        }
    }

    // Configure Axios callbacks.
    useEffect(() => {
        configureAuthHandlers({
            onTokenRefreshed: token => {
                setAccessToken(token);
            },

            onSessionExpired: () => {
                setAccessToken(null);
                setBusinesses([]);
                setSelectedBusiness(null);
            }
        });

        return () => {
            configureAuthHandlers({
                onTokenRefreshed: null,
                onSessionExpired: null
            });
        };
    }, []);

    // Restore session once when the provider starts.
    useEffect(() => {
        if (restoreStarted.current) return;

        restoreStarted.current = true;

        restoreSession();
    }, []);

    const value = {
        accessToken,
        isAuthenticated: !!accessToken,
        loading,
        businesses,
        selectedBusiness,
        business: selectedBusiness,
        setSelectedBusiness,
        selectBusiness,
        fetchBusinesses,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
