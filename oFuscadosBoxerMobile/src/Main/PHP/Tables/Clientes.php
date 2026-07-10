<?php
$jsonFile = '../../JSON/Clientes.json';
$jsonData = file_get_contents($jsonFile);
$clientes = json_decode($jsonData, true);

if ($clientes && is_array($clientes) && count($clientes) > 0) {
    $headers = array_keys($clientes[0]);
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
            <?php foreach ($clientes as $cliente): ?>
                <tr>
                    <?php foreach ($headers as $header): ?>
                        <td>
                            <?php 
                            $value = $cliente[$header];
                            if (is_null($value)) {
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
    echo '<div class="alert alert-warning">Nenhum cliente encontrado</div>';
}

?>
