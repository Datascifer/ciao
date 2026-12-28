use serde::{Deserialize, Serialize};
use std::{env, fs};

#[derive(Deserialize)]
struct Input {
    tracts: Vec<Tract>,
    libraries: Vec<Library>,
}

#[derive(Deserialize)]
struct Tract {
    id: String,
    name: String,
    city: String,
    point: [f64; 2],
    population: u64,
}

#[derive(Deserialize)]
struct Library {
    name: String,
    city: String,
    point: [f64; 2],
}

#[derive(Serialize)]
struct ResultRow {
    id: String,
    name: String,
    city: String,
    point: [f64; 2],
    population: u64,
    nearest_km: f64,
    nearest_library: String,
}

fn km(a: [f64; 2], b: [f64; 2]) -> f64 {
    let (lat1, lat2) = (a[1].to_radians(), b[1].to_radians());
    let dlat = lat2 - lat1;
    let dlon = (b[0] - a[0]).to_radians();
    let haversine = (dlat / 2.0).sin().powi(2)
        + lat1.cos() * lat2.cos() * (dlon / 2.0).sin().powi(2);
    6371.0088 * 2.0 * haversine.sqrt().asin()
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = env::args().collect();
    let input: Input = serde_json::from_str(&fs::read_to_string(&args[1])?)?;
    let rows: Vec<ResultRow> = input.tracts.into_iter().map(|tract| {
        let (distance, library) = input.libraries.iter()
            .filter(|library| library.city == tract.city)
            .map(|library| (km(tract.point, library.point), library))
            .min_by(|a, b| a.0.total_cmp(&b.0)).expect("each city needs libraries");
        ResultRow {
            id: tract.id, name: tract.name, city: tract.city, point: tract.point,
            population: tract.population,
            nearest_km: distance,
            nearest_library: library.name.clone(),
        }
    }).collect();
    fs::write(&args[2], serde_json::to_string(&rows)?)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::km;
    #[test]
    fn distance_is_symmetric_and_zero_at_origin() {
        let a = [-73.98, 40.75];
        let b = [-73.97, 40.76];
        assert_eq!(km(a, a), 0.0);
        assert!((km(a, b) - km(b, a)).abs() < 1e-9);
        assert!(km(a, b) > 1.0 && km(a, b) < 2.0);
    }
}
