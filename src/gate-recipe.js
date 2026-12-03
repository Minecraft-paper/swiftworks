// User-supplied Gate ASCII recipe; independently implemented with Canvas2D.
export const GATE_RECIPE = {
  renderMode:'characters',bgMode:'solid',bgBlur:12,bgOpacity:90,
  cellSize:3,coverage:77,invert:false,styleBlend:'source-over',
  charSet:'binary',customChars:'Rumonauta',brightness:0,contrast:158,
  edgeEmphasis:0,density:8,toneCurve:[{x:0,y:0},{x:1,y:1}],
  tint:'#3ca6ff',tintOpacity:0,overlayBlend:'multiply',saturation:100,grayscale:0,
  blurType:'off',blurAmount:35,blurAngle:0,directionalBothSides:false,
  tiltFocus:35,tiltPosition:50,tiltFeather:15,lensFocus:40,
  blurCenterX:50,blurCenterY:50,progressivePosition:55,progressiveReverse:false,
  pfx:{vignette:{enabled:false,intensity:38},scanLines:{enabled:false,intensity:40},
    chromatic:{enabled:false,intensity:15},bloom:{enabled:false,intensity:25},
    filmGrain:{enabled:false,intensity:30},glitch:{enabled:false,intensity:20},
    pixelate:{enabled:false,intensity:15},halftone:{enabled:false,intensity:20},filmDust:{enabled:false,intensity:20}},
  animated:true,animStyle:'wave',animSpeed:{enabled:true,intensity:161},
  animIntensity:{enabled:true,intensity:52},lights:{enabled:false,points:[]},
  mask:{enabled:false,tool:'freehand',brushSize:30,showOverlay:false,invert:false,dataUrl:null,shapes:[]}
};
