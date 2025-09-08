import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Session } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { MapPin, Phone } from 'lucide-react';

interface StaffCurrentProps {
  session: Session;
}

const StaffCurrent = ({ session }: StaffCurrentProps) => {
  const [latestOrder, setLatestOrder] = useState<any>(null);
  const [lastNotifiedBookingId, setLastNotifiedBookingId] = useState<string | null>(null);
  const [staffId, setStaffId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Request notification permission once
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Resolve current staff id for the logged-in user
  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const { data, error } = await supabase
          .from('staff')
          .select('id')
          .eq('user_id', session.user.id)
          .single();
        if (!error && data) setStaffId(data.id);
      } catch {}
    };
    fetchStaff();
  }, [session.user.id]);

  // Listen for new bookings for this staff member
  useEffect(() => {
    if (!staffId) return;
    const channel = supabase
      .channel('bookings_realtime_staff')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'bookings', filter: `staff_id=eq.${staffId}` },
        (payload) => {
          setLatestOrder(payload.new);
          const bookingId = payload.new.id as string | undefined;
          if (bookingId && bookingId === lastNotifiedBookingId) return; // already notified
          // notify once per booking id
          try {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('طلب جديد', { body: 'تم استلام طلب جديد من عميل.' });
            }
          } catch {}
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          }
          if (bookingId) setLastNotifiedBookingId(bookingId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [staffId]);

  return (
    <div className="p-4 pb-20">
      <audio ref={audioRef} src="/notification.mp3" preload="auto" />
      <h1 className="text-2xl font-bold text-foreground mb-6 arabic text-center">
        الطلبات الحالية
      </h1>

      {!latestOrder ? (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground arabic text-lg">{staffId ? 'لا توجد طلبات حالياً' : 'جاري التحميل...'}</p>
            <p className="text-sm text-muted-foreground arabic mt-2">ستظهر الطلبات الجديدة هنا عند وصولها</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="arabic">تفاصيل الطلب</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 arabic">
            <div className="flex justify-between"><span className="text-muted-foreground">الخدمة:</span><span>{latestOrder.service_name || '—'}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">الفئة:</span><span>{latestOrder.service_category || '—'}</span></div>
            {latestOrder.address && (<div className="flex justify-between"><span className="text-muted-foreground">العنوان:</span><span className="text-right">{latestOrder.address}</span></div>)}
            {latestOrder.agreed_price && (<div className="flex justify-between"><span className="text-muted-foreground">السعر:</span><span>{latestOrder.agreed_price}</span></div>)}
            {latestOrder.customer_location_lat && latestOrder.customer_location_lng && (
              <div className="mt-3">
                <div className="flex items-center gap-2 mb-2"><MapPin className="h-4 w-4" /><span>موقع العميل</span></div>
                <iframe
                  title="customer-location"
                  className="w-full h-48 rounded-lg border"
                  loading="lazy"
                  src={`https://www.google.com/maps?q=${latestOrder.customer_location_lat},${latestOrder.customer_location_lng}&output=embed`}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StaffCurrent;