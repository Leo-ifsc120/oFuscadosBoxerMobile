<?php
$jsonFile = '../../JSON/Servicos.json';

$jsonData = file_get_contents($jsonFile);
$servicos = json_decode($jsonData, true);

// Debug: Check JSON decode error
if ($servicos === null) {
    die('Erro ao decodificar JSON: ' . json_last_error_msg());
}

if ($servicos && is_array($servicos) && count($servicos) > 0) {
    $headers = array_keys($servicos[0]);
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
            <?php foreach ($servicos as $servico): ?>
                <tr>
                    <?php foreach ($headers as $header): ?>
                        <td>
                            <?php 
                            $value = $servico[$header];
                            
                            // Convert InStatus to readable text
                            if ($header === 'InStatus') {
                                if ($value == '1') {
                                    echo '<span class="badge bg-success">✓ Ativo</span>';
                                } elseif ($value == '0') {
                                    echo '<span class="badge bg-danger">✗ Inativo</span>';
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
    echo '<div class="alert alert-warning">Nenhum serviço encontrado</div>';
}
?>
