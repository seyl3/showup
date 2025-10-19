"use client";

import { useEffect } from "react";

export const DynamicBackground = () => {
  useEffect(() => {
    let resizeTimeout: NodeJS.Timeout;

    const adjustBackground = () => {
      // Use viewport dimensions instead of window dimensions
      const windowWidth = document.documentElement.clientWidth;
      const windowHeight = document.documentElement.clientHeight;
      const isPortrait = windowHeight > windowWidth;

      // Calculate responsive margins like the content does
      // Content uses max-w-4xl (1024px) with px-6 (24px on each side)
      const maxContentWidth = 1024;
      const basePadding = 24;

      // Calculate horizontal margin percentage
      let horizontalMargin = 0;
      if (windowWidth > maxContentWidth + basePadding * 2) {
        // On large screens, center content with margins
        horizontalMargin = (windowWidth - maxContentWidth) / 2;
      } else {
        // On smaller screens, use base padding
        horizontalMargin = basePadding;
      }

      // Calculate percentage for background positioning
      const marginPercentage = (horizontalMargin / windowWidth) * 100;

      // Remove existing background element if it exists
      let bgElement = document.getElementById("dynamic-bg");
      if (bgElement) {
        bgElement.remove();
      }

      // Create a new background element
      bgElement = document.createElement("div");
      bgElement.id = "dynamic-bg";
      bgElement.style.position = "fixed";
      bgElement.style.top = "0";
      bgElement.style.left = `${marginPercentage}%`;
      bgElement.style.width = `${100 - marginPercentage * 2}%`;
      bgElement.style.height = "100vh";
      bgElement.style.zIndex = "-1";
      bgElement.style.overflow = "hidden";

      // Effective dimensions for background
      const effectiveWidth = windowWidth - horizontalMargin * 2;
      const effectiveHeight = windowHeight;

      // Select the appropriate image based on orientation
      const imageSrc = isPortrait ? "/backNv.jpg" : "/backNvLarge.jpg";

      // Create image element
      const img = new Image();
      img.src = imageSrc;

      img.onload = () => {
        const imgAspectRatio = img.width / img.height;
        const screenAspectRatio = effectiveWidth / effectiveHeight;

        // Determine if we need to crop
        const widthScale = effectiveWidth / img.width;
        const heightScale = effectiveHeight / img.height;

        if (widthScale >= 1 && heightScale >= 1) {
          // Screen is smaller than image in both dimensions - use simple scaling
          const scale = Math.max(widthScale, heightScale);
          const imgElement = document.createElement("img");
          imgElement.src = imageSrc;
          imgElement.style.position = "absolute";
          imgElement.style.top = "50%";
          imgElement.style.left = "50%";
          imgElement.style.pointerEvents = "none";
          imgElement.style.width = `${img.width * scale}px`;
          imgElement.style.height = `${img.height * scale}px`;
          imgElement.style.transform = "translate(-50%, -50%)";

          bgElement.appendChild(imgElement);
        } else {
          // Image is too large - crop the middle and glue edges
          // We need to use canvas to crop and combine

          const canvas = document.createElement("canvas");
          canvas.width = effectiveWidth;
          canvas.height = effectiveHeight;
          const ctx = canvas.getContext("2d");

          if (ctx) {
            if (imgAspectRatio > screenAspectRatio) {
              // Image is wider - crop horizontally (remove middle, keep left/right)
              const targetWidth = effectiveHeight * imgAspectRatio;
              const excessWidth = targetWidth - effectiveWidth;
              const edgeWidth = effectiveWidth / 2;

              // Draw left edge
              ctx.drawImage(img, 0, 0, img.width / 2, img.height, 0, 0, edgeWidth, effectiveHeight);

              // Draw right edge
              ctx.drawImage(img, img.width / 2, 0, img.width / 2, img.height, edgeWidth, 0, edgeWidth, effectiveHeight);
            } else {
              // Image is taller - crop vertically (remove middle, keep top/bottom)
              const targetHeight = effectiveWidth / imgAspectRatio;
              const excessHeight = targetHeight - effectiveHeight;
              const edgeHeight = effectiveHeight / 2;

              // Draw top edge
              ctx.drawImage(img, 0, 0, img.width, img.height / 2, 0, 0, effectiveWidth, edgeHeight);

              // Draw bottom edge
              ctx.drawImage(
                img,
                0,
                img.height / 2,
                img.width,
                img.height / 2,
                0,
                edgeHeight,
                effectiveWidth,
                edgeHeight,
              );
            }

            // Convert canvas to image and append
            const croppedImg = document.createElement("img");
            croppedImg.src = canvas.toDataURL();
            croppedImg.style.position = "absolute";
            croppedImg.style.top = "0";
            croppedImg.style.left = "0";
            croppedImg.style.width = "100%";
            croppedImg.style.height = "100%";
            croppedImg.style.pointerEvents = "none";

            bgElement.appendChild(croppedImg);
          }
        }

        document.body.appendChild(bgElement);
      };
    };

    // Debounced resize handler for better performance
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        adjustBackground();
      }, 100); // Recalculate 100ms after user stops resizing
    };

    // Track previous dimensions to detect changes
    let lastWidth = document.documentElement.clientWidth;
    let lastHeight = document.documentElement.clientHeight;

    // Polling fallback for DevTools responsive mode (checks every 500ms)
    const pollInterval = setInterval(() => {
      const currentWidth = document.documentElement.clientWidth;
      const currentHeight = document.documentElement.clientHeight;

      if (currentWidth !== lastWidth || currentHeight !== lastHeight) {
        lastWidth = currentWidth;
        lastHeight = currentHeight;
        handleResize();
      }
    }, 500);

    // Adjust on mount
    adjustBackground();

    // Adjust on window resize
    window.addEventListener("resize", handleResize);

    // Also listen for orientation changes on mobile
    window.addEventListener("orientationchange", adjustBackground);

    // Listen for visual viewport changes (helpful for mobile browsers)
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleResize);
    }

    return () => {
      clearTimeout(resizeTimeout);
      clearInterval(pollInterval);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", adjustBackground);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", handleResize);
      }
      const bgElement = document.getElementById("dynamic-bg");
      if (bgElement) {
        bgElement.remove();
      }
    };
  }, []);

  return null; // This component doesn't render anything
};
