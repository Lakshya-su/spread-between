// Küpper et al. (2019), DOI 10.4209/aaqr.2019.01.0029.
// New-filter group. Trials are transcribed from Table 1; sensor readings
// are estimated from Figure 5 and rounded to the nearest 5 m³/h.
window.OfficePlacementData={
  sensors:[
    {name:'MiniDiSC 1',point:[4.1,1.35,.96]},
    {name:'MiniDiSC 2',point:[5.08,3.74,.88]},
    {name:'Partector 1',point:[.2,2.85,1.17]},
    {name:'Partector 2',point:[4.46,2.62,.9]}
  ],
  placements:[
    {label:'窗边上侧',point:[.76,.58,0],trials:[172,165,183,162],sensors:[170,170,170,170]},
    {label:'窗边下侧',point:[.83,3.24,0],trials:[200,192],sensors:[205,190,200,190]},
    {label:'下侧墙边',point:[3.84,3.68,0],trials:[132,142,153,158],sensors:[180,130,140,135]},
    {label:'桌下',point:[3.56,2.31,0],trials:[98,135],sensors:[115,125,100,125]}
  ]
};
