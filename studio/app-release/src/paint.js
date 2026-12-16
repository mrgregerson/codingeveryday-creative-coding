export function paintOperation(context, [shape, coordinates, stroke, fill, width]) {
  if (shape === 'pixels') {
    const [x, y, imageWidth, imageHeight, pixels] = coordinates;
    context.putImageData(new ImageData(pixels, imageWidth, imageHeight), x, y);
    return;
  }
  context.strokeStyle = stroke;
  context.fillStyle = fill;
  context.lineWidth = width || 1;
  context.beginPath();
  if (shape === 'line') {
    context.moveTo(coordinates[0], coordinates[1]);
    context.lineTo(coordinates[2], coordinates[3]);
  } else if (shape === 'circle') {
    context.arc(...coordinates, 0, 2 * Math.PI);
  } else {
    context.rect(...coordinates);
  }
  if (shape !== 'line') context.fill();
  if (width > 0) context.stroke();
}
