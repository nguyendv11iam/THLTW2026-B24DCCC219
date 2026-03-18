import { DeleteOutlined } from '@ant-design/icons';
import { Button, Spin } from 'antd';
import './style.less';

const LoadingPage = () => {
	const onClearCache = () => {
		localStorage.clear();
		sessionStorage.clear();
		window.location.href = '/';
		window.location.reload();
	};

	return (
		<div className='loading-content'>
			<Spin spinning size='large' />

			<h2>Vui lÃ²ng Ä‘á»£i trong giÃ¢y lÃ¡t</h2>
			<h3>Äang chuyá»ƒn hÆ°á»›ng tá»›i trang Ä‘Ã­ch...</h3>

			<span className='loading-description'>Náº¿u pháº£i chá» Ä‘á»£i quÃ¡ lÃ¢u, báº¡n cÃ³ thá»ƒ</span>
			<div className='loading-actions'>
				{/* <Button icon={<HomeOutlined />} type='primary' onClick={() => (window.location.href = '/')}>
					Vá» trang chá»§
				</Button> */}
				<Button type='link' danger icon={<DeleteOutlined />} onClick={onClearCache}>
					XÃ³a bá»™ nhá»› Ä‘á»‡m
				</Button>
			</div>
		</div>
	);
};

export default LoadingPage;

