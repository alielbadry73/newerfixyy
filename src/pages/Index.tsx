import { useState } from 'react';
import HomeScreen from '@/components/HomeScreen';
import AuthScreen from '@/components/AuthScreen';
import ServicesScreen from '@/components/ServicesScreen';
import BookingScreen from '@/components/BookingScreen';
import SuccessScreen from '@/components/SuccessScreen';
import CustomerApp from '@/components/CustomerApp';
import OrderContactScreen from '@/components/OrderContactScreen';
import StaffApp from '@/components/StaffApp';
import { Session } from '@supabase/supabase-js';

type AppState = 'home' | 'auth' | 'services' | 'booking' | 'contact' | 'success' | 'customer_app' | 'staff_app';

interface Service {
  id: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  category: 'electricity' | 'plumbing';
}

const Index = () => {
  const [currentScreen, setCurrentScreen] = useState<AppState>('home');
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [bookingData, setBookingData] = useState<any>(null);
  const [role, setRole] = useState<'customer' | 'staff' | null>(null);

  const handleGetStarted = () => {
    setCurrentScreen('auth');
  };

  const handleAuthSuccess = (userType: 'customer' | 'staff', newSession: Session) => {
    setSession(newSession);
    setRole(userType);
    setCurrentScreen(userType === 'customer' ? 'customer_app' : 'staff_app');
  };

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setCurrentScreen('contact');
  };

  const handleBookingSubmit = (data: any) => {
    setBookingData(data);
    setCurrentScreen('success');
  };

  const handleNewBooking = () => {
    setSelectedService(null);
    setBookingData(null);
    setCurrentScreen('services');
  };

  const handleBackToHome = () => {
    setCurrentScreen('home');
  };

  const handleBackToServices = () => {
    setCurrentScreen('services');
  };

  const handleBackToAuth = () => {
    setCurrentScreen('auth');
  };

  switch (currentScreen) {
    case 'home':
      return <HomeScreen onGetStarted={handleGetStarted} />;
    
    case 'auth':
      return (
        <AuthScreen 
          onAuthSuccess={handleAuthSuccess} 
          onBack={handleBackToHome}
        />
      );
    
    case 'services':
      return (
        <ServicesScreen 
          onServiceSelect={handleServiceSelect} 
          onBack={handleBackToAuth}
        />
      );
    
    case 'contact':
      return selectedService ? (
        <OrderContactScreen
          service={selectedService}
          onBack={handleBackToServices}
          onConfirm={(payload) => {
            setBookingData(payload);
            setCurrentScreen('success');
          }}
        />
      ) : null;
    
    case 'success':
      return bookingData ? (
        <SuccessScreen 
          bookingData={bookingData}
          onNewBooking={handleNewBooking}
        />
      ) : null;
    
    case 'customer_app':
      return session && role === 'customer' ? (
        <CustomerApp 
          session={session} 
          onServiceSelect={(service) => {
            setSelectedService(service);
            setCurrentScreen('contact');
          }}
        />
      ) : (
        <HomeScreen onGetStarted={handleGetStarted} />
      );
    case 'staff_app':
      return session && role === 'staff' ? <StaffApp session={session} /> : <HomeScreen onGetStarted={handleGetStarted} />;
    
    
    
    default:
      return <HomeScreen onGetStarted={handleGetStarted} />;
  }
};

export default Index;
