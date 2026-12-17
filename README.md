
# MapBiomas Fire Peru

**Annual and monthly mapping of burned areas in Peru using satellite imagery and deep learning.**

MapBiomas Fire Peru is an initiative of the MapBiomas Network
focused on mapping and monitoring burned areas across the
Peruvian territory using Landsat satellite imagery at a
spatial resolution of 30 meters.

The initiative provides historical information on the spatial
and temporal dynamics of fire, supporting environmental
monitoring, scientific research, territorial management,
conservation, and public policy.

This repository contains the scripts, algorithms, and
processing workflows used to generate burned area maps
and fire-related products for Peru.

---

## 🔥 Collections

| Collection | Period | Spatial Resolution | Source Code |
| :--- | :---: | :---: | :--- |
| Collection 1 | 2013–2024 | 30 m | Under construction |
| Collection 2 | 1990–2025 | 30 m | [Available](./collection-2/) |

---

## 🛰️ Methodology

The burned area mapping methodology is based on binary
classification using deep learning techniques to distinguish
burned from unburned areas.

The classification uses annual Landsat mosaics generated
by selecting observations with the lowest Normalized Burn
Ratio (NBR) value for each pixel.

The processing workflow is implemented using Google Earth
Engine, Google Cloud Platform, Python, and TensorFlow.

The workflow is organized into four main stages:

| Step | Processing Stage | Description |
| :---: | :--- | :--- |
| 1 | Mosaics | Generation of annual Landsat mosaics and spectral information for burned area detection. |
| 2 | Classification Algorithms | Sample processing, deep learning model training, and burned area classification. |
| 3 | Post-processing | Refinement and consolidation of classifications, including land use and land cover masking. |
| 4 | Annual Products | Generation of fire-related products and publication of final datasets. |

For a detailed description of the methodology, algorithms,
regionalization, and processing criteria, refer to the
Algorithm Theoretical Basis Document (ATBD).

- [ATBD – MapBiomas Fire Peru Collection 2 (English)](https://peru.mapbiomas.org/wp-content/uploads/sites/6/2026/12/ATBD-General-MapBiomas-Fuego-Peru-Col-2-EN.pdf)
- [Official methodology and product documentation](https://peru.mapbiomas.org/iniciativas-y-productos/fuego/mapeo-anual/)

---

## 📂 Repository Structure

```text
fire/
├── collection-2/
│   ├── step-1-mosaics/
│   ├── step-2-classification-algorithms/
│   ├── step-3-post-processing/
│   └── step-4-annual-products/
├── .gitignore
└── README.md
```

Each collection contains the scripts associated with its
specific methodological workflow, processing stages,
and product generation procedures.

---

## 📊 Fire Products

MapBiomas Fire Peru provides six main mapping products
for analyzing the historical dynamics of burned areas.

| Product | Description |
| :--- | :--- |
| Annual Burned Area | Spatial extent of areas affected by fire in each year. |
| Monthly Burned Area | Month in which fire was detected within each year. |
| Accumulated Burned Area | Spatial extent affected by fire at least once within a given period. |
| Fire Frequency | Number of years in which a pixel was mapped as burned within a given period. |
| Last Fire Year | Most recent year in which a pixel was mapped as burned. |
| Annual Fire Scar Size Range | Classification of annual fire scars into eight size categories based on their area in hectares. |

### Complementary Products

Additional datasets are generated to support spatial
analysis and the characterization of burned areas:

- Annual burned area by land use and land cover.
- Monthly burned area by land use and land cover.
- Accumulated burned area by land use and land cover.
- Fire frequency by land use and land cover.
- Annual fire scar identifiers.
- Annual fire scar area in hectares.

---

## ⚙️ Technologies and Tools

- Google Earth Engine (GEE)
- Google Cloud Platform (GCP)
- Landsat satellite imagery
- JavaScript
- Python
- TensorFlow
- Deep learning
- Remote sensing and geospatial analysis

---

## 🚀 Getting Started

Clone the repository:

```bash
git clone https://github.com/mapbiomas-peru/fire.git
```

Navigate to the corresponding collection and processing
stage to access the scripts.

Depending on the processing stage, the following
requirements may apply:

- Google Earth Engine account.
- Google Cloud project access.
- Python environment and required dependencies.
- Access to input datasets and Earth Engine assets.
- Configuration of collection-specific parameters.

Some processing workflows require access to internal
MapBiomas assets and computational resources.

---

## 🌎 Data Access

MapBiomas Fire Peru maps and statistics are available
through the official MapBiomas platforms and tools.

- [MapBiomas Peru Platform](https://plataforma.peru.mapbiomas.org/)
- [MapBiomas Fire Peru – Annual Mapping](https://peru.mapbiomas.org/iniciativas-y-productos/fuego/mapeo-anual/)
- [MapBiomas Peru Website](https://peru.mapbiomas.org/)
- [MapBiomas Peru GitHub](https://github.com/mapbiomas-peru)
- [MapBiomas Network](https://mapbiomas.org/)

### Google Earth Engine Assets

Public raster products for Collection 2 are available
under the following Earth Engine asset directory:

```text
projects/mapbiomas-public/assets/peru/fire/collection2/
```

Example of accessing the annual burned area product
in Google Earth Engine:

```javascript
var burnedArea = ee.Image(
  'projects/mapbiomas-public/assets/peru/fire/collection2/' +
  'mapbiomas_peru_fire_collection2_annual_burned_v1'
);

Map.addLayer(
  burnedArea.select('burned_area_2025').selfMask(),
  {min: 1, max: 1, palette: ['FF0000']},
  'Annual Burned Area - 2025'
);
```

Additional asset identifiers and data access options
are available on the official MapBiomas Fire Peru website.

---

## 🤝 Acknowledgments

MapBiomas Fire Peru is part of the collaborative efforts
of the MapBiomas Network, bringing together national
teams, research institutions, and technical specialists.

We acknowledge the methodological and technical
contributions of the MapBiomas Fire Mapping Network,
the Amazon Environmental Research Institute (IPAM),
and the MapBiomas Colombia team.

The processing workflows have been developed and
adapted to the geographic context, datasets, and
operational requirements of MapBiomas Peru.

Original authorship and methodological references
are acknowledged in the corresponding scripts
where available.

---

## 📖 Data Use and Citation

MapBiomas data are publicly available and free to use,
subject to appropriate attribution.

When using MapBiomas Fire Peru data, users should
acknowledge the initiative and identify the corresponding
collection, product, and temporal period.

For further information, please refer to the official
MapBiomas Peru website.

---

## 📌 Notes

This repository is under continuous development
and improvement.

Methodologies, algorithms, processing parameters,
and product specifications may evolve across collections.

Users should refer to the documentation associated
with each collection when reproducing the workflows
or using the resulting datasets.

---

**MapBiomas Peru | Fire Mapping and Monitoring**
