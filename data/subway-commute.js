// Azad, Ferrer-Cid and Ghandehari (2024), DOI 10.1371/journal.pone.0307096.
// Extracted from Zenodo 10157151, archive MD5 e8cfa0e4f2311e3356db8e027cef55a6.
// Path in the authors' graph: 358.0_3 → 439.0_3 → 442.0_L → 384.0_L.
// Platform means: NODES.csv. Train means: Links_with_two_StationID.xlsx.
// Distances: edges_lengths_modified_NEW.csv. Timing: exposure_citywide.py.
window.SubwayCommute = {
  speed:466.67,
  segments:[
    {label:'宾夕法尼亚车站',detail:'34 St–Penn Station',kind:'等车',line:'3',from:358,concentration:125.7,minutes:5},
    {label:'宾夕法尼亚车站 → 14 街',detail:'34 St–Penn Station → 14 St',kind:'乘车',line:'3',from:358,to:439,link:1165,concentration:42.9148617931034,meters:1593.1},
    {label:'14 街 → 第六大道',detail:'14 St → 6 Av',kind:'换乘',from:439,to:442,concentration:95.8,minutes:8},
    {label:'第六大道 → 联合广场',detail:'6 Av → 14 St–Union Sq',kind:'乘车',line:'L',from:442,to:384,link:1208,concentration:98.34269792,meters:584.5},
    {label:'联合广场',detail:'14 St–Union Sq',kind:'出站',line:'L',from:384,concentration:182.1,minutes:3}
  ]
};
