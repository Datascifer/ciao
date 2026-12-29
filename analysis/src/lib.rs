pub fn km(a: [f64; 2], b: [f64; 2]) -> f64 {
    let (lat1, lat2) = (a[1].to_radians(), b[1].to_radians());
    let dlat = lat2 - lat1;
    let dlon = (b[0] - a[0]).to_radians();
    let haversine = (dlat / 2.0).sin().powi(2)
        + lat1.cos() * lat2.cos() * (dlon / 2.0).sin().powi(2);
    6371.0088 * 2.0 * haversine.sqrt().asin()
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
