import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function Certificate() {
  const { registrationId } = useLocalSearchParams();
  const router = useRouter();
  const [registration, setRegistration] = useState(null);
  const [event, setEvent] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [registrationId]);

  async function fetchData() {
    const { data: reg } = await supabase
      .from('registrations')
      .select('*')
      .eq('id', registrationId)
      .single();

    if (reg) {
      setRegistration(reg);

      const { data: eventData } = await supabase
        .from('events').select('*').eq('id', reg.event_id).single();
      setEvent(eventData);

      const { data: profileData } = await supabase
        .from('profiles').select('*').eq('id', reg.user_id).single();
      setProfile(profileData);
    }
    setLoading(false);
  }

  function downloadCertificate() {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Georgia, serif; background: #fff; }
    .certificate {
      width: 900px; height: 636px;
      margin: 0 auto;
      border: 12px solid #6C63FF;
      padding: 48px;
      position: relative;
      background: linear-gradient(135deg, #fafafa 0%, #ffffff 100%);
    }
    .corner {
      position: absolute; width: 60px; height: 60px;
      border-color: #6C63FF; border-style: solid;
    }
    .corner-tl { top: 16px; left: 16px; border-width: 3px 0 0 3px; }
    .corner-tr { top: 16px; right: 16px; border-width: 3px 3px 0 0; }
    .corner-bl { bottom: 16px; left: 16px; border-width: 0 0 3px 3px; }
    .corner-br { bottom: 16px; right: 16px; border-width: 0 3px 3px 0; }
    .logo { text-align: center; font-size: 22px; color: #6C63FF; font-weight: bold; margin-bottom: 8px; }
    .subtitle { text-align: center; font-size: 13px; color: #999; letter-spacing: 3px; text-transform: uppercase; margin-bottom: 32px; }
    .cert-title { text-align: center; font-size: 42px; color: #1a1a2e; font-weight: bold; margin-bottom: 24px; }
    .presented { text-align: center; font-size: 14px; color: #666; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 12px; }
    .name { text-align: center; font-size: 48px; color: #6C63FF; font-style: italic; margin-bottom: 24px; border-bottom: 2px solid #6C63FF40; padding-bottom: 16px; }
    .desc { text-align: center; font-size: 16px; color: #444; line-height: 1.6; margin-bottom: 32px; }
    .event-name { color: #1a1a2e; font-weight: bold; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 16px; }
    .footer-item { text-align: center; }
    .footer-label { font-size: 11px; color: #999; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
    .footer-value { font-size: 14px; color: #333; font-weight: bold; }
    .seal { width: 80px; height: 80px; border-radius: 50%; background: #6C63FF; color: white; display: flex; align-items: center; justify-content: center; font-size: 28px; margin: 0 auto; }
    .cert-id { font-size: 10px; color: #ccc; text-align: center; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="certificate">
    <div class="corner corner-tl"></div>
    <div class="corner corner-tr"></div>
    <div class="corner corner-bl"></div>
    <div class="corner corner-br"></div>

    <div class="logo">⚡ EventForge</div>
    <div class="subtitle">Certificate of Attendance</div>
    <div class="cert-title">Certificate of Attendance</div>
    <div class="presented">This certifies that</div>
    <div class="name">${profile?.full_name || 'Attendee'}</div>
    <div class="desc">
      has successfully attended and participated in<br/>
      <span class="event-name">${event?.title}</span><br/>
      held on ${event?.start_date ? new Date(event.start_date).toDateString() : 'N/A'}
      ${event?.location ? `at ${event.location}` : ''}
    </div>

    <div class="footer">
      <div class="footer-item">
        <div class="footer-label">Date Issued</div>
        <div class="footer-value">${new Date().toDateString()}</div>
      </div>
      <div class="footer-item">
        <div class="seal">🏆</div>
        <div class="cert-id">ID: ${registrationId?.slice(0, 8)}</div>
      </div>
      <div class="footer-item">
        <div class="footer-label">Role</div>
        <div class="footer-value">${registration?.role || 'Attendee'}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `certificate-${event?.title?.replace(/\s+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    alert('Certificate downloaded! Open the file in your browser and print as PDF. 🏆');
  }

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#6C63FF" /></View>;

  if (!registration || !event) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Certificate not found</Text>
      </View>
    );
  }

  const eligible = registration.status === 'checked_in' || registration.status === 'confirmed';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Certificate</Text>
      </View>

      <View style={styles.content}>
        {/* Certificate Preview */}
        <View style={styles.certCard}>
          <View style={styles.certCornerTL} />
          <View style={styles.certCornerTR} />
          <View style={styles.certCornerBL} />
          <View style={styles.certCornerBR} />

          <Text style={styles.certLogo}>⚡ EventForge</Text>
          <Text style={styles.certSubtitle}>CERTIFICATE OF ATTENDANCE</Text>
          <Text style={styles.certTitle}>Certificate of{'\n'}Attendance</Text>
          <Text style={styles.certPresented}>THIS CERTIFIES THAT</Text>
          <Text style={styles.certName}>{profile?.full_name || 'Attendee'}</Text>
          <Text style={styles.certDesc}>
            has successfully attended{'\n'}
            <Text style={styles.certEventName}>{event.title}</Text>
          </Text>
          <Text style={styles.certDate}>
            {event.start_date ? new Date(event.start_date).toDateString() : 'N/A'}
          </Text>
          {event.location && (
            <Text style={styles.certLocation}>📍 {event.location}</Text>
          )}

          <View style={styles.certSeal}>
            <Text style={styles.certSealEmoji}>🏆</Text>
          </View>

          <Text style={styles.certId}>ID: #{registrationId?.slice(0, 8)}</Text>
        </View>

        {eligible ? (
          <>
            <TouchableOpacity style={styles.downloadButton} onPress={downloadCertificate}>
              <Text style={styles.downloadButtonText}>⬇️ Download Certificate</Text>
            </TouchableOpacity>
            <Text style={styles.downloadHint}>
              Downloads as HTML file — open in browser and print as PDF for best quality
            </Text>
          </>
        ) : (
          <View style={styles.notEligible}>
            <Text style={styles.notEligibleEmoji}>⚠️</Text>
            <Text style={styles.notEligibleText}>Certificate not available</Text>
            <Text style={styles.notEligibleSubtext}>
              You need to attend and check in at the event to receive a certificate.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f8ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16, color: '#999' },
  header: { backgroundColor: '#6C63FF', padding: 24, paddingTop: 60 },
  backText: { color: '#fff', fontSize: 16, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff' },
  content: { padding: 16 },
  certCard: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 32, marginBottom: 16, alignItems: 'center',
    borderWidth: 4, borderColor: '#6C63FF',
    shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2, shadowRadius: 16, elevation: 8,
    position: 'relative', overflow: 'hidden',
  },
  certCornerTL: { position: 'absolute', top: 12, left: 12, width: 24, height: 24, borderTopWidth: 2, borderLeftWidth: 2, borderColor: '#6C63FF' },
  certCornerTR: { position: 'absolute', top: 12, right: 12, width: 24, height: 24, borderTopWidth: 2, borderRightWidth: 2, borderColor: '#6C63FF' },
  certCornerBL: { position: 'absolute', bottom: 12, left: 12, width: 24, height: 24, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: '#6C63FF' },
  certCornerBR: { position: 'absolute', bottom: 12, right: 12, width: 24, height: 24, borderBottomWidth: 2, borderRightWidth: 2, borderColor: '#6C63FF' },
  certLogo: { fontSize: 18, fontWeight: '800', color: '#6C63FF', marginBottom: 4 },
  certSubtitle: { fontSize: 10, color: '#999', letterSpacing: 2, marginBottom: 16 },
  certTitle: { fontSize: 28, fontWeight: '800', color: '#1a1a2e', textAlign: 'center', marginBottom: 16 },
  certPresented: { fontSize: 11, color: '#999', letterSpacing: 2, marginBottom: 8 },
  certName: { fontSize: 28, color: '#6C63FF', fontStyle: 'italic', marginBottom: 16, textAlign: 'center' },
  certDesc: { fontSize: 13, color: '#555', textAlign: 'center', lineHeight: 20, marginBottom: 8 },
  certEventName: { fontWeight: '700', color: '#1a1a2e' },
  certDate: { fontSize: 13, color: '#666', marginBottom: 4 },
  certLocation: { fontSize: 12, color: '#999', marginBottom: 16 },
  certSeal: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#6C63FF', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  certSealEmoji: { fontSize: 24 },
  certId: { fontSize: 11, color: '#ccc' },
  downloadButton: { backgroundColor: '#6C63FF', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 8 },
  downloadButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  downloadHint: { fontSize: 12, color: '#999', textAlign: 'center', lineHeight: 18, marginBottom: 24 },
  notEligible: { alignItems: 'center', padding: 32, backgroundColor: '#fff', borderRadius: 12 },
  notEligibleEmoji: { fontSize: 40, marginBottom: 12 },
  notEligibleText: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 8 },
  notEligibleSubtext: { fontSize: 13, color: '#999', textAlign: 'center', lineHeight: 20 },
});