const primitives = [
  {
    "id": "PRIM1",
    "name": "Joy",
    "hex": "#FFFF00",
    "palette": "Creative Energy"
  },
  {
    "id": "PRIM2",
    "name": "Serenity",
    "hex": "#FFFFFF",
    "palette": "Still Waters"
  },
  {
    "id": "PRIM3",
    "name": "Expectation",
    "hex": "#9ACD32",
    "palette": "Summits & Shadows"
  },
  {
    "id": "PRIM4",
    "name": "Schadenfreude",
    "hex": "#666666",
    "palette": "Corroded Bonds"
  },
  {
    "id": "PRIM5",
    "name": "Perfectionism",
    "hex": "#7FFF00",
    "palette": "Friction & Flame"
  },
  {
    "id": "PRIM6",
    "name": "Envy",
    "hex": "#008000",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM7",
    "name": "Contentment",
    "hex": "#FFDAB9",
    "palette": "Summits & Shadows"
  },
  {
    "id": "PRIM8",
    "name": "Betrayal",
    "hex": "#6B8E23",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM9",
    "name": "Restlessness",
    "hex": "#FF7F24",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM10",
    "name": "Flooding",
    "hex": "#20B2AA",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM11",
    "name": "Yearning",
    "hex": "#4169E1",
    "palette": "Between Selves"
  },
  {
    "id": "PRIM12",
    "name": "Hurt",
    "hex": "#DC143C",
    "palette": "The Fragile Pulse"
  },
  {
    "id": "PRIM13",
    "name": "Dehumanization",
    "hex": "#B7410E",
    "palette": "Scorched Echo"
  },
  {
    "id": "PRIM14",
    "name": "Resignation",
    "hex": "#D3D3D3",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM15",
    "name": "Freudenfreude",
    "hex": "#98FF98",
    "palette": "Open Heart"
  },
  {
    "id": "PRIM16",
    "name": "Self-trust",
    "hex": "#FFBF00",
    "palette": "Fortified Edges"
  },
  {
    "id": "PRIM17",
    "name": "Awe",
    "hex": "#FFA500",
    "palette": "Friction & Flame"
  },
  {
    "id": "PRIM18",
    "name": "Sympathy",
    "hex": "#FFE4E1",
    "palette": "Open Heart"
  },
  {
    "id": "PRIM19",
    "name": "Resentment",
    "hex": "#9932CC",
    "palette": "Corroded Bonds"
  },
  {
    "id": "PRIM20",
    "name": "Belonging",
    "hex": "#32CD32",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM21",
    "name": "Self-compassion",
    "hex": "#FFFACD",
    "palette": "Reflective Depth"
  },
  {
    "id": "PRIM22",
    "name": "Fitting In",
    "hex": "#F5DEB3",
    "palette": "Between Selves"
  },
  {
    "id": "PRIM23",
    "name": "Guilt",
    "hex": "#8E4585",
    "palette": "Scorched Echo"
  },
  {
    "id": "PRIM24",
    "name": "Anguish",
    "hex": "#8B0000",
    "palette": "Drowned Twilight"
  },
  {
    "id": "PRIM25",
    "name": "Equanimity",
    "hex": "#EAE0C8",
    "palette": "Still Waters"
  },
  {
    "id": "PRIM26",
    "name": "Trust",
    "hex": "#008B8B",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM27",
    "name": "Avoidance",
    "hex": "#F5F5DC",
    "palette": "The Fragile Pulse"
  },
  {
    "id": "PRIM28",
    "name": "Insecurity",
    "hex": "#E6E6FA",
    "palette": "Between Selves"
  },
  {
    "id": "PRIM29",
    "name": "Perplexed",
    "hex": "#DEB887",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM30",
    "name": "Compassion",
    "hex": "#FFB6C1",
    "palette": "Open Heart"
  },
  {
    "id": "PRIM31",
    "name": "Boredom",
    "hex": "#BEBEBE",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM32",
    "name": "Despair",
    "hex": "#9400D3",
    "palette": "Drowned Twilight"
  },
  {
    "id": "PRIM33",
    "name": "Anxiety",
    "hex": "#FFD1DC",
    "palette": "The Fragile Pulse"
  },
  {
    "id": "PRIM34",
    "name": "Fear",
    "hex": "#000000",
    "palette": "The Fragile Pulse"
  },
  {
    "id": "PRIM35",
    "name": "Pride",
    "hex": "#0000FF",
    "palette": "Summits & Shadows"
  },
  {
    "id": "PRIM36",
    "name": "Stressed",
    "hex": "#D9E4DD",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM37",
    "name": "Amusement",
    "hex": "#FF7F50",
    "palette": "Playful Chaos"
  },
  {
    "id": "PRIM38",
    "name": "Calm",
    "hex": "#ADD8E6",
    "palette": "Still Waters"
  },
  {
    "id": "PRIM39",
    "name": "Happiness",
    "hex": "#F0E68C",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM40",
    "name": "Interest",
    "hex": "#00FF00",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM41",
    "name": "Contempt",
    "hex": "#708090",
    "palette": "Corroded Bonds"
  },
  {
    "id": "PRIM42",
    "name": "Dread",
    "hex": "#4B0082",
    "palette": "The Fragile Pulse"
  },
  {
    "id": "PRIM43",
    "name": "Apprehension",
    "hex": "#F4A460",
    "palette": "The Fragile Pulse"
  },
  {
    "id": "PRIM44",
    "name": "Foreboding Joy",
    "hex": "#FFA07A",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM45",
    "name": "Admiration",
    "hex": "#FFD700",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM46",
    "name": "Hate",
    "hex": "#36454F",
    "palette": "Corroded Bonds"
  },
  {
    "id": "PRIM47",
    "name": "Anticipation",
    "hex": "#FF8C00",
    "palette": "Friction & Flame"
  },
  {
    "id": "PRIM48",
    "name": "Gratitude",
    "hex": "#FFDEAD",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM49",
    "name": "Disappointment",
    "hex": "#A9A9A9",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM50",
    "name": "Defensiveness",
    "hex": "#787878",
    "palette": "Fortified Edges"
  },
  {
    "id": "PRIM51",
    "name": "Pity",
    "hex": "#D8BFD8",
    "palette": "Open Heart"
  },
  {
    "id": "PRIM52",
    "name": "Disconnection",
    "hex": "#8A8D8F",
    "palette": "Between Selves"
  },
  {
    "id": "PRIM53",
    "name": "Empathy",
    "hex": "#AFEEEE",
    "palette": "Open Heart"
  },
  {
    "id": "PRIM54",
    "name": "Nostalgia",
    "hex": "#8B4513",
    "palette": "Woven Time"
  },
  {
    "id": "PRIM55",
    "name": "Flow",
    "hex": "#48D1CC",
    "palette": "Creative Energy"
  },
  {
    "id": "PRIM56",
    "name": "Embarrassment",
    "hex": "#FFCBA4",
    "palette": "Scorched Echo"
  },
  {
    "id": "PRIM57",
    "name": "Shame",
    "hex": "#FF69B4",
    "palette": "Scorched Echo"
  },
  {
    "id": "PRIM58",
    "name": "Overwhelm",
    "hex": "#C0C0C0",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM59",
    "name": "Cognitive Dissonance",
    "hex": "#696969",
    "palette": "Reflective Depth"
  },
  {
    "id": "PRIM60",
    "name": "Melancholy",
    "hex": "#B0C4DE",
    "palette": "Woven Time"
  },
  {
    "id": "PRIM61",
    "name": "Lovelessness",
    "hex": "#6D6D6D",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM62",
    "name": "Sarcasm",
    "hex": "#CD853F",
    "palette": "Playful Chaos"
  },
  {
    "id": "PRIM63",
    "name": "Humiliation",
    "hex": "#E97451",
    "palette": "Scorched Echo"
  },
  {
    "id": "PRIM64",
    "name": "Regret",
    "hex": "#D2B48C",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM65",
    "name": "Wonder",
    "hex": "#7FFFD4",
    "palette": "Reflective Depth"
  },
  {
    "id": "PRIM66",
    "name": "Self-righteousness",
    "hex": "#CD7F32",
    "palette": "Corroded Bonds"
  },
  {
    "id": "PRIM67",
    "name": "Determination",
    "hex": "#8B008B",
    "palette": "Summits & Shadows"
  },
  {
    "id": "PRIM68",
    "name": "Jealousy",
    "hex": "#009900",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM69",
    "name": "Reminiscence",
    "hex": "#9370DB",
    "palette": "Woven Time"
  },
  {
    "id": "PRIM70",
    "name": "Vulnerability",
    "hex": "#FFC0CB",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM71",
    "name": "Exhilaration",
    "hex": "#FF003F",
    "palette": "Creative Energy"
  },
  {
    "id": "PRIM72",
    "name": "Relief",
    "hex": "#98FB98",
    "palette": "Still Waters"
  },
  {
    "id": "PRIM73",
    "name": "Boundary",
    "hex": "#2F4F4F",
    "palette": "Fortified Edges"
  },
  {
    "id": "PRIM74",
    "name": "Sadness",
    "hex": "#1E90FF",
    "palette": "Drowned Twilight"
  },
  {
    "id": "PRIM75",
    "name": "Humility",
    "hex": "#FFFAFA",
    "palette": "Reflective Depth"
  },
  {
    "id": "PRIM76",
    "name": "Paradox",
    "hex": "#800080",
    "palette": "Reflective Depth"
  },
  {
    "id": "PRIM77",
    "name": "Comparative Suffering",
    "hex": "#DB7093",
    "palette": "Open Heart"
  },
  {
    "id": "PRIM78",
    "name": "Heartbreak",
    "hex": "#B22222",
    "palette": "Fading Trust"
  },
  {
    "id": "PRIM79",
    "name": "Bittersweetness",
    "hex": "#DAA520",
    "palette": "Creative Energy"
  },
  {
    "id": "PRIM80",
    "name": "Grief",
    "hex": "#00008B",
    "palette": "Drowned Twilight"
  },
  {
    "id": "PRIM81",
    "name": "Hubris",
    "hex": "#B87333",
    "palette": "Summits & Shadows"
  },
  {
    "id": "PRIM82",
    "name": "Connection",
    "hex": "#00CED1",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM83",
    "name": "Excitement",
    "hex": "#FF4500",
    "palette": "Creative Energy"
  },
  {
    "id": "PRIM84",
    "name": "Tranquility",
    "hex": "#4682B4",
    "palette": "Still Waters"
  },
  {
    "id": "PRIM85",
    "name": "Discouragement",
    "hex": "#808000",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM86",
    "name": "Surprise",
    "hex": "#FF00FF",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM87",
    "name": "Disgust",
    "hex": "#556B2F",
    "palette": "Corroded Bonds"
  },
  {
    "id": "PRIM88",
    "name": "Love",
    "hex": "#FF1493",
    "palette": "Social Mirror"
  },
  {
    "id": "PRIM89",
    "name": "Bewilderment",
    "hex": "#CCCCFF",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM90",
    "name": "Loneliness",
    "hex": "#B0E0E6",
    "palette": "Between Selves"
  },
  {
    "id": "PRIM91",
    "name": "Curiosity",
    "hex": "#FFDA03",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM92",
    "name": "Frustration",
    "hex": "#FF6347",
    "palette": "Weathered Bloom"
  },
  {
    "id": "PRIM93",
    "name": "Worry",
    "hex": "#FAD6A5",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM94",
    "name": "Anger",
    "hex": "#FF0000",
    "palette": "Scorched Echo"
  },
  {
    "id": "PRIM95",
    "name": "Irony",
    "hex": "#BC8F8F",
    "palette": "Uncharted Mind"
  },
  {
    "id": "PRIM96",
    "name": "Vindication",
    "hex": "#DA70D6",
    "palette": "Summits & Shadows"
  },
  {
    "id": "PRIM97",
    "name": "Comparison",
    "hex": "#007BA7",
    "palette": "Fortified Edges"
  },
  {
    "id": "PRIM98",
    "name": "Hopelessness",
    "hex": "#483D8B",
    "palette": "Drowned Twilight"
  },
  {
    "id": "PRIM99",
    "name": "Invisible",
    "hex": "#778899",
    "palette": "Between Selves"
  },
  {
    "id": "PRIM100",
    "name": "Reverence",
    "hex": "#6A5ACD",
    "palette": "Reflective Depth"
  }
];
