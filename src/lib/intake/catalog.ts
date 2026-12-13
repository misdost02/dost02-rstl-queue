import type { AnalysisService } from './types';
// Transcribed from the ten supplied DOST02-RSTL posters. PHP reference only.
// Demo IDs are not hosted database UUIDs. Package methods are not stated on posters.
export const referenceServices: AnalysisService[] = [
  {
    "id": "demo-water-arsenic",
    "name": "Arsenic",
    "family": "HEAVY_METALS",
    "method": "GFAAS",
    "reference_fee_php": 1080,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-cadmium",
    "name": "Cadmium",
    "family": "HEAVY_METALS",
    "method": "GFAAS",
    "reference_fee_php": 1000,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-color",
    "name": "Color",
    "family": "PHYSICOCHEMICAL",
    "method": "Platinum Cobalt Standard Method",
    "reference_fee_php": 300,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-lead",
    "name": "Lead",
    "family": "HEAVY_METALS",
    "method": "GFAAS",
    "reference_fee_php": 1000,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-nitrates",
    "name": "Nitrates",
    "family": "PHYSICOCHEMICAL",
    "method": "Ultraviolet Spectrophotometric Screening Method",
    "reference_fee_php": 850,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-ph",
    "name": "pH",
    "family": "PHYSICOCHEMICAL",
    "method": "Potentiometry",
    "reference_fee_php": 350,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-tds",
    "name": "Total Dissolved Solids",
    "family": "PHYSICOCHEMICAL",
    "method": "TDS Meter",
    "reference_fee_php": 600,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-turbidity",
    "name": "Turbidity",
    "family": "PHYSICOCHEMICAL",
    "method": "Nephelometric",
    "reference_fee_php": 300,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-chlorine",
    "name": "Residual Chlorine",
    "family": "PHYSICOCHEMICAL",
    "method": "Spectrophotometry",
    "reference_fee_php": 400,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-chem-package-7",
    "name": "Chemical water package \u2014 7 parameters (without Nitrates and Residual Chlorine)",
    "family": "PHYSICOCHEMICAL",
    "method": null,
    "reference_fee_php": 2000,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-chem-package-8",
    "name": "Chemical water package \u2014 8 parameters (without Residual Chlorine)",
    "family": "PHYSICOCHEMICAL",
    "method": null,
    "reference_fee_php": 2800,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-chem-package-9",
    "name": "Chemical water package \u2014 9 parameters",
    "family": "PHYSICOCHEMICAL",
    "method": null,
    "reference_fee_php": 3200,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-hpc",
    "name": "Heterotrophic Plate Count",
    "family": "MICROBIOLOGICAL",
    "method": "Pour Plate Method",
    "reference_fee_php": 550,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-total-coliform",
    "name": "Total Coliform Count",
    "family": "MICROBIOLOGICAL",
    "method": "MPN",
    "reference_fee_php": 550,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-fecal-coliform",
    "name": "Fecal Coliform Count",
    "family": "MICROBIOLOGICAL",
    "method": "MPN",
    "reference_fee_php": 550,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-ecoli",
    "name": "Escherichia coli Count",
    "family": "MICROBIOLOGICAL",
    "method": "MPN",
    "reference_fee_php": 1000,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-micro-package-1",
    "name": "Microbiological water package 1 \u2014 Heterotrophic Plate Count | Total Coliform Count | Fecal Coliform Count",
    "family": "MICROBIOLOGICAL",
    "method": null,
    "reference_fee_php": 1200,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-micro-package-2",
    "name": "Microbiological water package 2 \u2014 Total Coliform Count | Fecal Coliform Count",
    "family": "MICROBIOLOGICAL",
    "method": null,
    "reference_fee_php": 650,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-micro-package-3",
    "name": "Microbiological water package 3 \u2014 Heterotrophic Plate Count | Total Coliform Count | Escherichia coli Count",
    "family": "MICROBIOLOGICAL",
    "method": null,
    "reference_fee_php": 1700,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-water-micro-package-4",
    "name": "Microbiological water package 4 \u2014 Total Coliform Count | Escherichia coli Count",
    "family": "MICROBIOLOGICAL",
    "method": null,
    "reference_fee_php": 1100,
    "categories": [
      "POTABLE_WATER",
      "WASTEWATER"
    ]
  },
  {
    "id": "demo-food-fat",
    "name": "Crude Fat",
    "family": "PHYSICOCHEMICAL",
    "method": "Solvent Extraction",
    "reference_fee_php": 960,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-protein",
    "name": "Crude Protein",
    "family": "PHYSICOCHEMICAL",
    "method": "Block Digestion",
    "reference_fee_php": 1000,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-ethanol",
    "name": "Ethanol in Wine",
    "family": "PHYSICOCHEMICAL",
    "method": "Steam Distillation/Pycnometer",
    "reference_fee_php": 470,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-moisture",
    "name": "Moisture",
    "family": "PHYSICOCHEMICAL",
    "method": "Air Oven",
    "reference_fee_php": 400,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-acidity",
    "name": "Total Acidity",
    "family": "PHYSICOCHEMICAL",
    "method": "Titrimetry",
    "reference_fee_php": 300,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-ash",
    "name": "Ash",
    "family": "PHYSICOCHEMICAL",
    "method": "Gravimetry",
    "reference_fee_php": 550,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-apc",
    "name": "Aerobic Plate Counts",
    "family": "MICROBIOLOGICAL",
    "method": "Pour Plate Method",
    "reference_fee_php": 550,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-total-coliform",
    "name": "Total Coliform Count",
    "family": "MICROBIOLOGICAL",
    "method": "MPN",
    "reference_fee_php": 550,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-yeast-mold",
    "name": "Yeast and Mold Counts",
    "family": "MICROBIOLOGICAL",
    "method": "Pour Plate Method",
    "reference_fee_php": 550,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-food-ecoli",
    "name": "Escherichia coli Count",
    "family": "MICROBIOLOGICAL",
    "method": "MPN",
    "reference_fee_php": 1000,
    "categories": [
      "RAW_FOOD",
      "PROCESSED_FOOD",
      "FEEDS"
    ]
  },
  {
    "id": "demo-plant-panel",
    "name": "Phytochemical Screening \u2014 flavonoids, saponins & tannins",
    "family": "PHYTOCHEMICAL",
    "method": "Guevarra 2005",
    "reference_fee_php": 487.5,
    "categories": [
      "PLANT_EXTRACT"
    ]
  },
  {
    "id": "demo-plant-ast",
    "name": "Antimicrobial Susceptibility Test \u2014 S. aureus",
    "family": "MICROBIOLOGICAL",
    "method": "Paper Disc Diffusion",
    "reference_fee_php": 600,
    "categories": [
      "PLANT_EXTRACT"
    ]
  },
  {
    "id": "demo-plant-ecoli",
    "name": "Antimicrobial Susceptibility Test \u2014 E. coli",
    "family": "MICROBIOLOGICAL",
    "method": "Paper Disc Diffusion",
    "reference_fee_php": 600,
    "categories": [
      "PLANT_EXTRACT"
    ]
  },
  {
    "id": "demo-plant-calbicans",
    "name": "Antimicrobial Susceptibility Test \u2014 C. albicans",
    "family": "MICROBIOLOGICAL",
    "method": "Paper Disc Diffusion",
    "reference_fee_php": 600,
    "categories": [
      "PLANT_EXTRACT"
    ]
  },
  {
    "id": "demo-plant-scerevisiae",
    "name": "Antimicrobial Susceptibility Test \u2014 S. cerevisiae",
    "family": "MICROBIOLOGICAL",
    "method": "Paper Disc Diffusion",
    "reference_fee_php": 600,
    "categories": [
      "PLANT_EXTRACT"
    ]
  },
  {
    "id": "demo-plant-aniger",
    "name": "Antimicrobial Susceptibility Test \u2014 A. niger",
    "family": "MICROBIOLOGICAL",
    "method": "Paper Disc Diffusion",
    "reference_fee_php": 600,
    "categories": [
      "PLANT_EXTRACT"
    ]
  }
];
