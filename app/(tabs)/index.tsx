import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import CameraView from '@/components/CameraView';
import ImageRegionSelector from '@/components/ImageRegionSelector';
import { OCRService } from '@/services/ocrService';

type AppState = 'home' | 'camera' | 'selecting' | 'processing' | 'result';

export default function HomeScreen() {
  const [appState, setAppState] = useState<AppState>('home');
  const [capturedImage, setCapturedImage] = useState<string>('');
  const [ocrResult, setOcrResult] = useState<string>('');
  const [, setIsLoading] = useState(false);

  const handleTakePhoto = () => {
    setAppState('camera');
  };

  const handleSelectFromLibrary = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedImage(result.assets[0].uri);
        setAppState('selecting');
      }
    } catch {
      Alert.alert('Error', 'No se pudo seleccionar la imagen');
    }
  };

  const handlePhotoTaken = (uri: string) => {
    setCapturedImage(uri);
    setAppState('selecting');
  };

  const handleRegionSelected = async (croppedImageUri: string) => {
    setAppState('processing');
    setIsLoading(true);
    
    try {
      const result = await OCRService.processImage(croppedImageUri);
      
      if (result.success && result.text) {
        setOcrResult(result.text);
        setAppState('result');
      } else {
        Alert.alert(
          'Error de OCR', 
          result.error || 'No se pudo procesar la imagen. Verifica que el servidor esté ejecutándose en el puerto 800.'
        );
        setAppState('home');
      }
    } catch {
      Alert.alert('Error', 'Error de conexión con el servidor OCR');
      setAppState('home');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setCapturedImage('');
    setOcrResult('');
    setAppState('home');
  };

  const handleStartOver = () => {
    setCapturedImage('');
    setOcrResult('');
    setAppState('home');
  };

  // Estado de cámara
  if (appState === 'camera') {
    return (
      <CameraView 
        onPhotoTaken={handlePhotoTaken} 
        onCancel={handleCancel}
      />
    );
  }

  // Estado de selección de región
  if (appState === 'selecting') {
    return (
      <ImageRegionSelector
        imageUri={capturedImage}
        onRegionSelected={handleRegionSelected}
        onCancel={handleCancel}
      />
    );
  }

  // Estado de procesamiento
  if (appState === 'processing') {
    return (
      <ThemedView style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <ThemedText style={styles.processingText}>Procesando imagen con OCR...</ThemedText>
        <ThemedText style={styles.waitText}>Por favor espera un momento</ThemedText>
      </ThemedView>
    );
  }

  // Estado de resultado
  if (appState === 'result') {
    return (
      <ThemedView style={styles.container}>
        <ThemedView style={styles.header}>
          <ThemedText type="title">📄 Texto Extraído</ThemedText>
        </ThemedView>
        
        <ScrollView style={styles.resultContainer}>
          <ThemedView style={styles.resultBox}>
            <ThemedText style={styles.resultText}>{ocrResult}</ThemedText>
          </ThemedView>
        </ScrollView>
        
        <ThemedView style={styles.buttonContainer}>
          <TouchableOpacity style={styles.primaryButton} onPress={handleStartOver}>
            <Ionicons name="camera" size={20} color="white" />
            <ThemedText style={styles.buttonText}>Nueva imagen</ThemedText>
          </TouchableOpacity>
        </ThemedView>
      </ThemedView>
    );
  }

  // Estado inicial (home)
  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title">📷 OCR App</ThemedText>
        <ThemedText style={styles.subtitle}>
          Captura texto de imágenes fácilmente
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.mainContent}>
        <ThemedView style={styles.featuresContainer}>
          <ThemedView style={styles.feature}>
            <Ionicons name="camera" size={32} color="#007AFF" />
            <ThemedText style={styles.featureTitle}>1. Toma una foto</ThemedText>
            <ThemedText style={styles.featureText}>Usa la cámara o selecciona una imagen</ThemedText>
          </ThemedView>
          
          <ThemedView style={styles.feature}>
            <Ionicons name="crop" size={32} color="#007AFF" />
            <ThemedText style={styles.featureTitle}>2. Selecciona la región</ThemedText>
            <ThemedText style={styles.featureText}>Elige el área con texto de interés</ThemedText>
          </ThemedView>
          
          <ThemedView style={styles.feature}>
            <Ionicons name="text" size={32} color="#007AFF" />
            <ThemedText style={styles.featureTitle}>3. Extrae el texto</ThemedText>
            <ThemedText style={styles.featureText}>Obtén el texto de la imagen procesada</ThemedText>
          </ThemedView>
        </ThemedView>
      </ThemedView>

      <ThemedView style={styles.buttonContainer}>
        <TouchableOpacity style={styles.primaryButton} onPress={handleTakePhoto}>
          <Ionicons name="camera" size={20} color="white" />
          <ThemedText style={styles.buttonText}>Tomar foto</ThemedText>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.secondaryButton} onPress={handleSelectFromLibrary}>
          <Ionicons name="images" size={20} color="#007AFF" />
          <ThemedText style={styles.secondaryButtonText}>Seleccionar imagen</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 8,
    opacity: 0.7,
  },
  mainContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  featuresContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 30,
  },
  feature: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  featureText: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 30,
    gap: 15,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#007AFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  processingText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
    textAlign: 'center',
  },
  waitText: {
    fontSize: 14,
    marginTop: 8,
    opacity: 0.7,
    textAlign: 'center',
  },
  resultContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultBox: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 20,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  resultText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#2c3e50',
  },
});
