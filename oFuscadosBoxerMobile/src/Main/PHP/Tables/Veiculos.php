<?php
$jsonFile = '../../JSON/Veiculos.json';
$jsonData = file_get_contents($jsonFile);
$veiculos = json_decode($jsonData, true);

if ($veiculos && is_array($veiculos) && count($veiculos) > 0) {
    $headers = array_keys($veiculos[0]);
    ?>
    <table class="table table-striped table-hover table-bordered">
        <thead class="table-light">
            <tr>
                <?php foreach ($headers as $header): ?>
                    <th><?php echo htmlspecialchars($header); ?></th>
                <?php endforeach; ?>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($veiculos as $veiculo): ?>
                <tr>
                    <?php foreach ($headers as $header): ?>
                        <td>
                            <?php 
                            $value = $veiculo[$header];
                            
                            // Convert InStatus to readable text
                            if ($header === 'InStatus') {
                                if ($value == '1') {
                                    echo '<span class="badge bg-success">✓ Na oficina</span>';
                                } elseif ($value == '0') {
                                    echo '<span class="badge bg-danger">✗ Fora da oficina</span>';
                                } else {
                                    echo htmlspecialchars($value);
                                }
                            } elseif (is_null($value)) {
                                echo '<em class="text-muted">-</em>';
                            } else {
                                echo htmlspecialchars(substr($value, 0, 50));
                                if (strlen($value) > 50) echo '...';
                            }
                            ?>
                        </td>
                    <?php endforeach; ?>
                </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
    <?php
} else {
    echo '<div class="alert alert-warning">Nenhum veículo encontrado</div>';
}
?>
