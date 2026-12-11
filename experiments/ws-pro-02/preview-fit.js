// Visual scaling is separate from the CSS viewport used by the website.
export function previewGeometry(availableWidth,availableHeight,requestedWidth,fit=true){
 const w=Math.max(0,Math.floor(availableWidth)),h=Math.max(0,Math.floor(availableHeight));
 const width=requestedWidth==null?w:Math.max(1,Math.floor(requestedWidth));
 const scale=fit&&width>0&&w>0?Math.min(1,w/width):1;
 const height=h>0?Math.floor(h/scale):0;
 return {width,height,scale,displayWidth:Math.min(width,width*scale),displayHeight:height*scale};
}
