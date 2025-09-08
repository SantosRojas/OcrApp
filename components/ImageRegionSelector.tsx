import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImageManipulator from 'expo-image-manipulator';
import React, { useRef, useState } from 'react';
import {
  Alert,
  PanResponder,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { ThemedText } from './ThemedText';

interface ImageRegionSelectorProps {
  imageUri: string;
  onRegionSelected: (croppedImageUri: string) => void;
  onCancel: () => void;
}

interface SelectionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export default function ImageRegionSelector({
  imageUri,
  onRegionSelected,
  onCancel,
}: ImageRegionSelectorProps) {
  const [imageLayout, setImageLayout] = useState({ width: 0, height: 0, x: 0, y: 0 });
  const [selectionBox, setSelectionBox] = useState<SelectionBox>({
    x: 50,
    y: 100,
    width: 200,
    height: 150,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [activeCorner, setActiveCorner] = useState<string | null>(null);
  const lastGesture = useRef({ x: 0, y: 0 });

  const handleImageLayout = (event: any) => {
    const { x, y, width, height } = event.nativeEvent.layout;
    setImageLayout({ x, y, width, height });
    
    // Centrar la selección inicial en la imagen cuando esté lista
    if (width > 0 && height > 0) {
      setSelectionBox({
        x: width * 0.2,
        y: height * 0.3,
        width: width * 0.6,
        height: height * 0.4,
      });
    }
  };

  // PanResponder principal que maneja tanto movimiento como redimensionamiento
  const mainPanResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (evt) => {
      const { locationX, locationY } = evt.nativeEvent;
      const cornerSize = 40; // Área sensible más grande para las esquinas
      
      // Determinar si está tocando una esquina (con área más grande)
      if (locationX <= cornerSize && locationY <= cornerSize) {
        setActiveCorner('topLeft');
      } else if (locationX >= selectionBox.width - cornerSize && locationY <= cornerSize) {
        setActiveCorner('topRight');
      } else if (locationX <= cornerSize && locationY >= selectionBox.height - cornerSize) {
        setActiveCorner('bottomLeft');
      } else if (locationX >= selectionBox.width - cornerSize && locationY >= selectionBox.height - cornerSize) {
        setActiveCorner('bottomRight');
      } else {
        // Área central para mover
        setIsDragging(true);
      }
      
      lastGesture.current = { x: 0, y: 0 };
    },
    onPanResponderMove: (event, gestureState) => {
      const { dx, dy } = gestureState;
      
      if (activeCorner) {
        setSelectionBox(prev => {
          const newBox = { ...prev };
          switch (activeCorner) {
            case 'topLeft':
              newBox.x = Math.max(0, prev.x + dx);
              newBox.y = Math.max(0, prev.y + dy);
              newBox.width = Math.max(50, prev.width - dx);
              newBox.height = Math.max(50, prev.height - dy);
              break;
            case 'topRight':
              newBox.y = Math.max(0, prev.y + dy);
              newBox.width = Math.max(50, prev.width + dx);
              newBox.height = Math.max(50, prev.height - dy);
              break;
            case 'bottomLeft':
              newBox.x = Math.max(0, prev.x + dx);
              newBox.width = Math.max(50, prev.width - dx);
              newBox.height = Math.max(50, prev.height + dy);
              break;
            case 'bottomRight':
              newBox.width = Math.max(50, prev.width + dx);
              newBox.height = Math.max(50, prev.height + dy);
              break;
          }
          return newBox;
        });
      } else if (isDragging) {
        // Mover
        setSelectionBox(prev => {
          let newX = Math.max(0, Math.min(prev.x + dx, imageLayout.width - prev.width));
          let newY = Math.max(0, Math.min(prev.y + dy, imageLayout.height - prev.height));
          return { ...prev, x: newX, y: newY };
        });
      }
    },
    onPanResponderRelease: () => {
      setIsDragging(false);
      setActiveCorner(null);
    },
  });

  const cropImage = async () => {
    try {
      if (imageLayout.width === 0 || imageLayout.height === 0) {
        Alert.alert('Error', 'La imagen no está lista. Inténtalo de nuevo.');
        return;
      }

      // Primero obtenemos las dimensiones reales de la imagen usando ImageManipulator
      const imageInfo = await ImageManipulator.manipulateAsync(
        imageUri,
        [],
        { format: ImageManipulator.SaveFormat.JPEG }
      );

      // Calcular las dimensiones de la imagen visible considerando contentFit="contain"
      const imageAspectRatio = imageInfo.width / imageInfo.height;
      const containerAspectRatio = imageLayout.width / imageLayout.height;
      
      let visibleImageWidth, visibleImageHeight, offsetX = 0, offsetY = 0;
      
      if (imageAspectRatio > containerAspectRatio) {
        // La imagen es más ancha, se ajusta al ancho del contenedor
        visibleImageWidth = imageLayout.width;
        visibleImageHeight = imageLayout.width / imageAspectRatio;
        offsetY = (imageLayout.height - visibleImageHeight) / 2;
      } else {
        // La imagen es más alta, se ajusta a la altura del contenedor
        visibleImageHeight = imageLayout.height;
        visibleImageWidth = imageLayout.height * imageAspectRatio;
        offsetX = (imageLayout.width - visibleImageWidth) / 2;
      }

      // Ajustar las coordenadas de selección considerando el offset
      const adjustedSelectionBox = {
        x: selectionBox.x - offsetX,
        y: selectionBox.y - offsetY,
        width: selectionBox.width,
        height: selectionBox.height,
      };

      // Calculamos la escala entre la imagen visible y la imagen real
      const scaleX = imageInfo.width / visibleImageWidth;
      const scaleY = imageInfo.height / visibleImageHeight;
      
      const cropData = {
        originX: Math.max(0, Math.round(adjustedSelectionBox.x * scaleX)),
        originY: Math.max(0, Math.round(adjustedSelectionBox.y * scaleY)),
        width: Math.round(adjustedSelectionBox.width * scaleX),
        height: Math.round(adjustedSelectionBox.height * scaleY),
      };

      console.log('Image layout:', imageLayout);
      console.log('Real image dimensions:', { width: imageInfo.width, height: imageInfo.height });
      console.log('Visible image dimensions:', { width: visibleImageWidth, height: visibleImageHeight });
      console.log('Offset:', { offsetX, offsetY });
      console.log('Selection box:', selectionBox);
      console.log('Adjusted selection box:', adjustedSelectionBox);
      console.log('Scale factors:', { scaleX, scaleY });
      console.log('Crop data:', cropData);

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            crop: cropData,
          },
        ],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );

      onRegionSelected(result.uri);
    } catch (error) {
      console.error('Error cropping image:', error);
      Alert.alert('Error', 'No se pudo recortar la imagen. Inténtalo de nuevo.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        
        <ThemedText style={styles.title}>Seleccionar Región</ThemedText>
        
        <TouchableOpacity onPress={cropImage} style={styles.headerButton}>
          <Ionicons name="checkmark" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          contentFit="contain"
          onLayout={handleImageLayout}
        />
        
        {/* Overlay con selección */}
        {imageLayout.width > 0 && (
          <View style={styles.overlay}>
            {/* Marco de selección */}
            <View
              {...mainPanResponder.panHandlers}
              style={[
                styles.selectionBox,
                {
                  left: selectionBox.x,
                  top: selectionBox.y,
                  width: selectionBox.width,
                  height: selectionBox.height,
                  borderColor: isDragging ? '#00C851' : activeCorner ? '#FF6B6B' : '#007AFF',
                  backgroundColor: isDragging 
                    ? 'rgba(0, 200, 81, 0.15)' 
                    : activeCorner 
                    ? 'rgba(255, 107, 107, 0.15)'
                    : 'rgba(0, 123, 255, 0.15)',
                },
              ]}
            >
              {/* Esquinas para redimensionar */}
              <View 
                style={[
                  styles.resizeHandle, 
                  styles.topLeft,
                  { backgroundColor: activeCorner === 'topLeft' ? '#FF6B6B' : '#007AFF' }
                ]} 
              />
              <View 
                style={[
                  styles.resizeHandle, 
                  styles.topRight,
                  { backgroundColor: activeCorner === 'topRight' ? '#FF6B6B' : '#007AFF' }
                ]} 
              />
              <View 
                style={[
                  styles.resizeHandle, 
                  styles.bottomLeft,
                  { backgroundColor: activeCorner === 'bottomLeft' ? '#FF6B6B' : '#007AFF' }
                ]} 
              />
              <View 
                style={[
                  styles.resizeHandle, 
                  styles.bottomRight,
                  { backgroundColor: activeCorner === 'bottomRight' ? '#FF6B6B' : '#007AFF' }
                ]} 
              />
              
              {/* Etiqueta de instrucción */}
              {!isDragging && !activeCorner && (
                <View style={styles.labelContainer}>
                  <ThemedText style={styles.selectionLabel}>
                    🖐️ Toca para mover
                  </ThemedText>
                </View>
              )}
              
              {isDragging && (
                <View style={styles.labelContainer}>
                  <ThemedText style={styles.activeLabel}>
                    Moviendo...
                  </ThemedText>
                </View>
              )}
              
              {activeCorner && (
                <View style={styles.labelContainer}>
                  <ThemedText style={styles.activeLabel}>
                    Redimensionando...
                  </ThemedText>
                </View>
              )}
            </View>
          </View>
        )}
      </View>
      
      <View style={styles.instructions}>
        <View style={styles.instructionRow}>
          <Ionicons name="move" size={18} color="#007AFF" />
          <ThemedText style={styles.instructionText}>
            Toca el centro y arrastra para mover
          </ThemedText>
        </View>
        <View style={styles.instructionRow}>
          <Ionicons name="resize" size={18} color="#007AFF" />
          <ThemedText style={styles.instructionText}>
            Toca las esquinas azules para redimensionar
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: 'white',
  },
  headerButton: {
    padding: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
  },
  image: {
    flex: 1,
    width: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  selectionBox: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#007AFF',
    backgroundColor: 'rgba(0, 123, 255, 0.15)',
    minWidth: 50,
    minHeight: 50,
    borderStyle: 'dashed',
  },
  resizeHandle: {
    position: 'absolute',
    width: 24,
    height: 24,
    backgroundColor: '#007AFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  topLeft: {
    top: -12,
    left: -12,
  },
  topRight: {
    top: -12,
    right: -12,
  },
  bottomLeft: {
    bottom: -12,
    left: -12,
  },
  bottomRight: {
    bottom: -12,
    right: -12,
  },
  labelContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -12 }],
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  selectionLabel: {
    color: 'white',
    fontWeight: '500',
    fontSize: 12,
    textAlign: 'center',
  },
  activeLabel: {
    color: '#00C851',
    fontWeight: '600',
    fontSize: 12,
    textAlign: 'center',
  },
  instructions: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  controlGroup: {
    alignItems: 'center',
  },
  controlLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    color: '#666',
  },
  controlButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  smallButton: {
    backgroundColor: '#007AFF',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    gap: 10,
  },
  instructionText: {
    fontSize: 13,
    flex: 1,
    color: '#555',
  },
});
