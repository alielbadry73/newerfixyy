import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MapPin, User, Phone, MessageSquare, ArrowRight, Camera, Image, PhoneCall, MessageCircle, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Service {
  id: string;
  name: string;
  description: string;
  price: string;
  duration: string;
  category: 'electricity' | 'plumbing';
}

interface OrderContactScreenProps {
  service: Service;
  onBack: () => void;
  onConfirm: (payload: any) => void;
}

const OrderContactScreen = ({ service, onBack, onConfirm }: OrderContactScreenProps) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [agreedPrice, setAgreedPrice] = useState('');
  const [staff, setStaff] = useState<{ id: string; name: string; phone: string } | null>(null);

  useEffect(() => {
    const fetchStaff = async () => {
      const { data } = await supabase.from('staff').select('id,name,phone').limit(1);
      if (data && data.length > 0) setStaff({ id: data[0].id, name: data[0].name, phone: data[0].phone });
    };
    fetchStaff();
    // Try auto-detect location on page load
    detectLocation();
  }, []);

  const detectLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setIsGettingLocation(false);
        },
        (err) => {
          console.warn('Geolocation denied/error', err);
          setIsGettingLocation(false);
        },
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
      );
    } else {
      setIsGettingLocation(false);
      alert('الموقع الجغرافي غير مدعوم');
    }
  };

  const handleImageSelect = (files: FileList | null) => {
    if (!files) return;
    const previews: string[] = [];
    for (const file of Array.from(files)) {
      previews.push(URL.createObjectURL(file));
    }
    setImages((prev) => [...prev, ...previews]);
  };

  const openWhatsApp = () => {
    if (!staff?.phone) return;
    const phoneIntl = staff.phone.replace(/^0/, '2');
    const msg = encodeURIComponent(`مرحباً، بشأن خدمة: ${service.name}`);
    window.open(`https://wa.me/${phoneIntl}?text=${msg}`, '_blank');
  };

  const callStaff = () => {
    if (!staff?.phone) return;
    window.location.href = `tel:${staff.phone}`;
  };

  const confirmOrder = async () => {
    try {
      // Ensure user and customer id
      const { data: userRes } = await supabase.auth.getUser();
      const userId = userRes?.user?.id;
      if (!userId) throw new Error('لم يتم العثور على المستخدم');
      const { data: customerRow, error: customerErr } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();
      if (customerErr) throw customerErr;

      // Insert booking
      const { data: inserted, error: insertErr } = await supabase
        .from('bookings')
        .insert({
          customer_id: customerRow.id,
          staff_id: staff?.id || null,
          service_name: service.name,
          service_category: service.category,
          customer_location_lat: location?.lat ?? null,
          customer_location_lng: location?.lng ?? null,
          address,
          agreed_price: agreedPrice ? Number(agreedPrice) : null,
          status: 'pending',
          notes
        })
        .select('*')
        .single();
      if (insertErr) throw insertErr;

      onConfirm({
        booking: inserted,
        service,
        customerData: { name, phone, address, notes, location },
        images,
        agreedPrice,
        staff
      });
    } catch (e) {
      alert('تعذر إنشاء الحجز، حاول مرة أخرى');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Button variant="ghost" onClick={onBack} className="mb-2 text-primary hover:text-primary/80">
          <ArrowRight className="ml-2 h-4 w-4" /> العودة
        </Button>

        <Card className="border-0 bg-card/95 backdrop-blur-sm shadow-lg">
          <CardHeader className="arabic">
            <CardTitle className="text-xl font-bold text-foreground">التواصل مع الفني</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 arabic">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold">{service.name}</div>
                {staff && <div className="text-sm text-muted-foreground">الفني: {staff.name}</div>}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={openWhatsApp}>
                  <MessageCircle className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" onClick={callStaff}>
                  <PhoneCall className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="relative mb-3">
                  <User className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="الاسم الكامل" value={name} onChange={(e) => setName(e.target.value)} className="pr-10 text-right" dir="rtl" />
                </div>
                <div className="relative mb-3">
                  <Phone className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="01xxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} className="pr-10" dir="ltr" maxLength={11} />
                </div>
                <div className="relative mb-3">
                  <MapPin className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea placeholder="العنوان" value={address} onChange={(e) => setAddress(e.target.value)} className="pr-10 text-right resize-none" dir="rtl" rows={3} />
                </div>
                <Button type="button" variant="outline" onClick={detectLocation} disabled={isGettingLocation} className="w-full">
                  {isGettingLocation ? 'جاري تحديد الموقع...' : 'تحديد موقعي الحالي'}
                </Button>
              </div>
              <div>
                <div className="mb-2 font-bold">صور الأجزاء المطلوبة</div>
                <div className="flex gap-2 mb-3">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer text-sm">
                    <Camera className="h-4 w-4" /> التقاط صورة
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleImageSelect(e.target.files)} />
                  </label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer text-sm">
                    <Image className="h-4 w-4" /> من المعرض
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleImageSelect(e.target.files)} />
                  </label>
                </div>
                {images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {images.map((src, idx) => (
                      <img key={idx} src={src} alt="preview" className="w-full h-16 object-cover rounded" />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <Input type="number" value={agreedPrice} onChange={(e) => setAgreedPrice(e.target.value)} placeholder="السعر المتفق عليه" className="text-right" dir="rtl" />
            </div>

            <Button onClick={confirmOrder} className="w-full btn-hero text-lg py-6 font-bold">
              <CheckCircle className="ml-2 h-5 w-5" /> تأكيد الطلب
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default OrderContactScreen;



