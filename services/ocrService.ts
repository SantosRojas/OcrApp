interface OCRResponse {
  success: boolean;
  text?: string;
  error?: string;
}

export class OCRService {
  private static readonly BASE_URL = 'http://192.168.1.121:8000';
  
  /**
   * Envía una imagen recortada al servidor OCR
   * @param imageUri URI de la imagen procesada
   * @returns Respuesta del servidor OCR
   */
  static async processImage(imageUri: string): Promise<OCRResponse> {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'image.jpg',
      } as any);

      const response = await fetch(`${this.BASE_URL}/ocr/`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      if (result.error) {
        throw new Error(result.error);
      }

      return {
        success: true,
        text: result.text,
      };
    } catch (error) {
      console.error('Error processing image:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }
}
  
  
