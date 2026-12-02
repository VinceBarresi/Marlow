package com.marlow.shop.ui.orders

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.marlow.shop.LocalSession
import com.marlow.shop.api.ApiError
import com.marlow.shop.model.OrderDetail
import com.marlow.shop.model.TrackingInfo
import com.marlow.shop.util.Money
import com.marlow.shop.util.a11y
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrderDetailScreen(number: String, onBack: () -> Unit) {
  val api = LocalSession.current.client
  val scope = rememberCoroutineScope()
  var order by remember { mutableStateOf<OrderDetail?>(null) }
  var tracking by remember { mutableStateOf<TrackingInfo?>(null) }
  var isLoading by remember { mutableStateOf(true) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var receiptText by remember { mutableStateOf<String?>(null) }
  var returnReason by remember { mutableStateOf("") }
  var returnStatus by remember { mutableStateOf<String?>(null) }

  LaunchedEffect(number) {
    isLoading = true
    try {
      val detail = api.order(number)
      order = detail
      returnStatus = runCatching { api.orderReturn(number)?.status }.getOrNull()
      val shipment = detail.shipment
      if (shipment != null) {
        tracking =
          runCatching {
            val token = api.shippingAccessToken().accessToken
            api.tracking(shipment.trackingNumber, token)
          }.getOrNull()
      }
      errorMessage = null
    } catch (e: ApiError) {
      errorMessage = e.message
    } catch (e: Exception) {
      errorMessage = e.message
    } finally {
      isLoading = false
    }
  }

  Column(Modifier.fillMaxSize()) {
    TopAppBar(
      title = { Text(number) },
      navigationIcon = {
        IconButton(onClick = onBack) {
          Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
        }
      },
    )
    when {
      isLoading ->
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
          CircularProgressIndicator()
        }
      order != null -> {
        val o = order!!
        Column(
          Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          Text(o.status.replace('_', ' '), modifier = Modifier.a11y("order-status"))
          val discount = o.discountCents ?: 0
          if (discount > 0) {
            Text(
              "Promo ${o.promoCode ?: ""} -${Money.format(discount)}",
              modifier = Modifier.a11y("order-promo"),
            )
          }
          if (o.status == "delivered") {
            returnStatus?.let {
              Text("Return $it", modifier = Modifier.a11y("order-return-status"))
            } ?: run {
              androidx.compose.material3.OutlinedTextField(
                returnReason,
                { returnReason = it },
                label = { Text("Return reason") },
                modifier = Modifier.fillMaxWidth().a11y("order-return-reason"),
              )
              Button(
                onClick = {
                  scope.launch {
                    try {
                      api.requestReturn(o.number, returnReason)
                      returnStatus = "requested"
                    } catch (e: ApiError) {
                      errorMessage = e.message
                    }
                  }
                },
                modifier = Modifier.a11y("order-return-submit"),
              ) { Text("Request return") }
            }
          }
          Text("Total ${Money.format(o.totalCents)}")
          Text("${o.shipTo.name} — ${o.shipTo.city}, ${o.shipTo.region}")
          o.giftMessage?.takeIf { it.isNotBlank() }?.let { gift ->
            Text("Gift message: $gift", modifier = Modifier.a11y("order-gift-message"))
          }
          o.lines.forEach { line ->
            Text("${line.quantity}× ${line.name} — ${Money.format(line.lineTotalCents)}")
          }
          val ship = o.shipment
          if (ship != null) {
            Text(ship.carrier, modifier = Modifier.a11y("order-tracking-carrier"))
            Text(ship.trackingNumber, modifier = Modifier.a11y("order-tracking-number"))
            Text((tracking?.status ?: ship.status), modifier = Modifier.a11y("order-tracking-status"))
          }
          Button(
            onClick = {
              scope.launch {
                try {
                  receiptText = api.orderReceipt(number)
                } catch (e: ApiError) {
                  errorMessage = e.message
                } catch (e: Exception) {
                  errorMessage = e.message
                }
              }
            },
            modifier = Modifier.a11y("order-download-receipt"),
          ) {
            Text("Download receipt")
          }
        }
      }
      else -> Text(errorMessage ?: "Order not found", Modifier.padding(16.dp))
    }
  }

  receiptText?.let { body ->
    AlertDialog(
      onDismissRequest = { receiptText = null },
      title = { Text("Receipt") },
      text = {
        Text(body, modifier = Modifier.a11y("order-receipt-body"))
      },
      confirmButton = {
        TextButton(
          onClick = { receiptText = null },
          modifier = Modifier.a11y("order-receipt-close"),
        ) { Text("Close") }
      },
    )
  }
}
