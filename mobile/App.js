import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  ActivityIndicator, 
  Dimensions, 
  Alert,
  Platform,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { Camera, useCameraPermissions, CameraView } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Camera as CameraIcon, Video, X, Upload, Home, Grid, Check, Smartphone, Trash2 } from 'lucide-react-native';
import { theme } from './src/theme';
import { UPLOAD_URL, LIST_URL, VIEW_URL } from './config';

const { width, height } = Dimensions.get('window');

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [mediaLibraryPermission, requestMediaLibraryPermission] = MediaLibrary.usePermissions();
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [lastCapturedMedia, setLastCapturedMedia] = useState(null);
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [currentTab, setCurrentTab] = useState('home'); // 'home', 'gallery'
  const [recording, setRecording] = useState(false);
  const cameraRef = useRef(null);

  useEffect(() => {
    fetchMediaList();
  }, []);

  const fetchMediaList = async () => {
    setLoading(true);
    try {
      const response = await fetch(LIST_URL);
      const data = await response.json();
      setMediaList(data);
    } catch (err) {
      console.error("Error fetching media list:", err);
      // Fallback or empty list
    } finally {
      setLoading(false);
    }
  };

  const handleCapture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: true,
        });
        setLastCapturedMedia({ uri: photo.uri, type: 'image/jpeg' });
        setIsCameraOpen(false);
      } catch (err) {
        console.error("Capture error:", err);
        Alert.alert("Error", "Could not take picture");
      }
    }
  };

  const handleRecord = async () => {
    if (cameraRef.current) {
      if (recording) {
        cameraRef.current.stopRecording();
      } else {
        try {
          setRecording(true);
          const video = await cameraRef.current.recordAsync();
          setLastCapturedMedia({ uri: video.uri, type: 'video/mp4' });
          setIsCameraOpen(false);
        } catch (err) {
          console.error("Record error:", err);
        } finally {
          setRecording(false);
        }
      }
    }
  };

  const handleUpload = async () => {
    if (!lastCapturedMedia) return;

    setUploading(true);
    const formData = new FormData();
    const uriParts = lastCapturedMedia.uri.split('.');
    const fileExtension = uriParts[uriParts.length - 1];

    formData.append('file', {
      uri: lastCapturedMedia.uri,
      name: `captured_${Date.now()}.${fileExtension}`,
      type: lastCapturedMedia.type,
    });

    try {
      const response = await fetch(UPLOAD_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (response.ok) {
        Alert.alert("Success", "Media uploaded to VisionVault!");
        setLastCapturedMedia(null);
        fetchMediaList();
        setCurrentTab('gallery');
      } else {
        Alert.alert("Error", "Upload failed.");
      }
    } catch (err) {
      console.error("Upload error:", err);
      Alert.alert("Error", "Connection to server failed. Please check backend address.");
    } finally {
      setUploading(false);
    }
  };

  if (!permission) {
    return <View style={styles.center}><ActivityIndicator color={theme.colors.primary} size="large" /></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>We need your permission to show the camera</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderHome = () => (
    <View style={styles.homeContainer}>
      <View style={styles.heroSection}>
        <View style={styles.brandContainer}>
          <View style={styles.iconCircle}>
            <Smartphone size={32} color={theme.colors.primary} />
          </View>
          <Text style={styles.brandTitle}>VisionVault</Text>
        </View>
        <Text style={styles.subtitle}>Secure mobile gateway to your private archive</Text>
      </View>

      <View style={styles.actionCard}>
        <Text style={styles.cardHeader}>Capture New Media</Text>
        <View style={styles.captureOptions}>
          <TouchableOpacity 
            style={[styles.captureButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setIsCameraOpen(true)}
          >
            <CameraIcon size={24} color={theme.colors.text} />
            <Text style={styles.captureButtonText}>Quick Snap</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.captureButton, { backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border }]}
            onPress={() => setIsCameraOpen(true)}
          >
            <Video size={24} color={theme.colors.text} />
            <Text style={styles.captureButtonText}>Record</Text>
          </TouchableOpacity>
        </View>
      </View>

      {lastCapturedMedia && (
        <View style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle}>Recent Capture</Text>
            <TouchableOpacity onPress={() => setLastCapturedMedia(null)}>
              <Trash2 size={20} color={theme.colors.danger} />
            </TouchableOpacity>
          </View>
          <Image source={{uri:lastCapturedMedia.uri}} style={styles.previewImage} />
          <TouchableOpacity 
            style={styles.uploadBtn} 
            onPress={handleUpload}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color={theme.colors.text} />
            ) : (
              <>
                <Upload size={20} color={theme.colors.text} />
                <Text style={styles.uploadBtnText}>Vault to Cloud</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{mediaList.length}</Text>
          <Text style={styles.statLabel}>Stored Items</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>Cloud</Text>
          <Text style={styles.statLabel}>Storage Status</Text>
        </View>
      </View>
    </View>
  );

  const renderGallery = () => (
    <ScrollView style={styles.galleryContainer} showsVerticalScrollIndicator={false}>
      <Text style={styles.galleryHeading}>Media Repository</Text>
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <View style={styles.mediaGrid}>
          {mediaList.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No items archived yet.</Text>
            </View>
          ) : (
            mediaList.map((media) => (
              <View key={media.id} style={styles.mediaItem}>
                <Image 
                  source={{ uri: VIEW_URL(media.id) }} 
                  style={styles.mediaThumb} 
                />
                <View style={styles.itemBadge}>
                  <Text style={styles.badgeText}>{media.type.split('/')[1].toUpperCase()}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      )}
      <View style={{ height: 100 }} />
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.mainContainer}>
      <StatusBar barStyle="light-content" />
      
      {isCameraOpen ? (
        <View style={styles.cameraContainer}>
          <CameraView 
            ref={cameraRef}
            style={styles.camera}
          >
            <View style={styles.cameraUI}>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setIsCameraOpen(false)}>
                <X size={30} color="#fff" />
              </TouchableOpacity>
              
              <View style={styles.cameraControls}>
                <TouchableOpacity 
                  style={[styles.shutterBtn, recording && { backgroundColor: theme.colors.error }]} 
                  onPress={handleCapture}
                  onLongPress={handleRecord}
                />
                <Text style={styles.cameraHint}>Tap for Photo, Long Press for Video</Text>
              </View>
            </View>
          </CameraView>
        </View>
      ) : (
        <>
          <View style={styles.content}>
            {currentTab === 'home' ? renderHome() : renderGallery()}
          </View>

          {/* Bottom Tabs */}
          <View style={styles.tabBar}>
            <TouchableOpacity 
              style={styles.tabItem} 
              onPress={() => setCurrentTab('home')}
            >
              <Home size={24} color={currentTab === 'home' ? theme.colors.primary : theme.colors.textSecondary} />
              <Text style={[styles.tabLabel, currentTab === 'home' && { color: theme.colors.primary }]}>Home</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.tabItem} 
              onPress={() => setCurrentTab('gallery')}
            >
              <Grid size={24} color={currentTab === 'gallery' ? theme.colors.primary : theme.colors.textSecondary} />
              <Text style={[styles.tabLabel, currentTab === 'gallery' && { color: theme.colors.primary }]}>Archive</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  homeContainer: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  heroSection: {
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.xxl,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    lineHeight: 24,
  },
  actionCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  captureOptions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  captureButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: theme.borderRadius.lg,
    gap: theme.spacing.sm,
  },
  captureButtonText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 15,
  },
  previewCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    overflow: 'hidden',
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
  },
  previewTitle: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#000',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.success,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  uploadBtnText: {
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  galleryContainer: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  galleryHeading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
    paddingTop: 10,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  mediaItem: {
    width: (width - 48 - 8) / 2, // 2 columns minus gap and padding
    aspectRatio: 1,
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.card,
  },
  mediaThumb: {
    width: '100%',
    height: '100%',
  },
  itemBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.textSecondary,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    height: 70,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingBottom: 5,
  },
  tabItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: 12,
    marginTop: 4,
    color: theme.colors.textSecondary,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraUI: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    padding: 24,
  },
  closeBtn: {
    alignSelf: 'flex-start',
    marginTop: 20,
  },
  cameraControls: {
    alignItems: 'center',
    marginBottom: 40,
  },
  shutterBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  cameraHint: {
    color: '#fff',
    fontSize: 14,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  permissionText: {
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: theme.colors.primary,
    padding: 16,
    borderRadius: 8,
  },
  buttonText: {
    color: theme.colors.text,
    fontWeight: 'bold',
  }
});
